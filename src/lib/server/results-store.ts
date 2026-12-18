/**
 * Where real daily results live. Server-only (used by /api/results).
 *
 * 1. Redis (recommended for a deployed site): set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN,
 *    or KV_REST_API_URL + KV_REST_API_TOKEN (the names Vercel's Upstash integration adds).
 *    Talks to Upstash's REST API with fetch, so there's no extra dependency.
 * 2. Otherwise a JSON file in ./.data/ (or GROOVLE_DATA_DIR). Fine for `npm run dev` or a single
 *    server you run yourself; NOT for serverless hosting, where the disk is wiped. On Vercel
 *    without Redis the API answers 503 instead of silently losing results.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

export interface ResultsStore {
  /** Records a player's total once per day. Returns false if this player already submitted. */
  add(date: string, playerId: string, total: number): Promise<boolean>;
  /** total score → number of players */
  totals(date: string): Promise<Record<string, number>>;
}

export class StoreNotConfigured extends Error {}

// ── Redis via Upstash REST ─────────────────────────────────────────────
function redisStore(url: string, token: string): ResultsStore {
  const call = async <T>(...cmd: (string | number)[]): Promise<T> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmd),
      cache: "no-store",
    });
    const json = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || json.error) throw new Error(`Redis ${cmd[0]} failed: ${json.error ?? res.status}`);
    return json.result as T;
  };
  const TTL = 60 * 60 * 24 * 400; // keep ~13 months
  return {
    async add(date, playerId, total) {
      const added = await call<number>("SADD", `groovle:players:${date}`, playerId);
      if (!added) return false;
      await call("HINCRBY", `groovle:totals:${date}`, String(total), 1);
      await call("EXPIRE", `groovle:players:${date}`, TTL);
      await call("EXPIRE", `groovle:totals:${date}`, TTL);
      return true;
    },
    async totals(date) {
      const flat = (await call<string[] | null>("HGETALL", `groovle:totals:${date}`)) ?? [];
      const out: Record<string, number> = {};
      for (let i = 0; i + 1 < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]);
      return out;
    },
  };
}

// ── JSON file (local dev / self-hosted single server) ──────────────────
interface FileData {
  days: Record<string, { players: string[]; totals: Record<string, number> }>;
}

function fileStore(dir: string): ResultsStore {
  const file = path.join(dir, "results.json");
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  };
  const read = async (): Promise<FileData> => {
    try {
      return JSON.parse(await fs.readFile(file, "utf8")) as FileData;
    } catch {
      return { days: {} };
    }
  };
  return {
    add: (date, playerId, total) =>
      serial(async () => {
        const data = await read();
        const day = (data.days[date] ??= { players: [], totals: {} });
        if (day.players.includes(playerId)) return false;
        day.players.push(playerId);
        day.totals[total] = (day.totals[total] ?? 0) + 1;
        await fs.mkdir(dir, { recursive: true });
        const tmp = `${file}.${process.pid}.tmp`;
        await fs.writeFile(tmp, JSON.stringify(data));
        await fs.rename(tmp, file);
        return true;
      }),
    totals: (date) => serial(async () => ({ ...((await read()).days[date]?.totals ?? {}) })),
  };
}

let store: ResultsStore | null = null;

export function getStore(): ResultsStore {
  if (store) return store;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return (store = redisStore(url, token));
  if (process.env.VERCEL && !process.env.GROOVLE_DATA_DIR) {
    throw new StoreNotConfigured("No Redis configured: add Upstash Redis to this Vercel project to enable the leaderboard.");
  }
  return (store = fileStore(process.env.GROOVLE_DATA_DIR ?? path.join(process.cwd(), ".data")));
}
