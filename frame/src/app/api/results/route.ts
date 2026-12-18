import type { NextRequest } from "next/server";
import { puzzleNumber, ROUNDS, STAGES, totalFromStages, type DayResults } from "@/lib/game";
import { utcDateKey } from "@/lib/date";
import { getStore, StoreNotConfigured } from "@/lib/server/results-store";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PLAYER = /^[A-Za-z0-9-]{16,64}$/;

/** Results are accepted for today's puzzle, and yesterday's (a run that finished just after midnight UTC). */
function acceptedDates(): string[] {
  const now = new Date();
  return [utcDateKey(now), utcDateKey(new Date(now.getTime() - 86_400_000))];
}

async function load(date: string): Promise<DayResults> {
  const totals = await getStore().totals(date);
  return { date, players: Object.values(totals).reduce((a, n) => a + n, 0), totals };
}

function fail(err: unknown) {
  if (err instanceof StoreNotConfigured) return Response.json({ error: err.message }, { status: 503 });
  console.error("[Groovle] results API", err);
  return Response.json({ error: "Leaderboard storage is unavailable." }, { status: 503 });
}

const noStore = { "Cache-Control": "no-store" };

/** GET /api/results?date=YYYY-MM-DD → that day's score distribution. */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? utcDateKey(new Date());
  if (!DATE.test(date) || puzzleNumber(date) < 1) return Response.json({ error: "Bad date" }, { status: 400 });
  try {
    return Response.json(await load(date), { headers: noStore });
  } catch (err) {
    return fail(err);
  }
}

/**
 * POST /api/results { date, playerId, stages: (0-4 | null)[5] }
 * The server works out the total from the zoom each round was solved on, so a client can't
 * post an impossible score, and each anonymous player ID counts once per day.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const { date, playerId, stages } = (body ?? {}) as { date?: unknown; playerId?: unknown; stages?: unknown };
  const validStages =
    Array.isArray(stages) &&
    stages.length === ROUNDS &&
    stages.every((s) => s === null || (Number.isInteger(s) && s >= 0 && s < STAGES.length));
  if (typeof date !== "string" || !acceptedDates().includes(date)) return Response.json({ error: "Results are only accepted for today's puzzle" }, { status: 400 });
  if (typeof playerId !== "string" || !PLAYER.test(playerId)) return Response.json({ error: "Bad player id" }, { status: 400 });
  if (!validStages) return Response.json({ error: "Bad rounds" }, { status: 400 });

  try {
    const total = totalFromStages(stages as (number | null)[]);
    const added = await getStore().add(date, playerId, total);
    return Response.json({ ...(await load(date)), added, total }, { headers: noStore });
  } catch (err) {
    return fail(err);
  }
}
