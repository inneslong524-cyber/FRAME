import { puzzles, type AlbumPuzzle } from "@/data/puzzles";
import { catalog } from "@/data/catalog";
import { daysBetween } from "./date";
import { compact } from "./fuzzy";
import { hashString, mulberry32 } from "./rng";

/** Day #1 of FRAME. Puzzle numbers count up from here. */
export const LAUNCH_DATE = "2026-12-16";

export const ROUNDS = 5;
export const MAX_ROUND_SCORE = 1000;
export const MAX_TOTAL = ROUNDS * MAX_ROUND_SCORE;
/** Seconds on the clock for each round. */
export const ROUND_SECONDS = 30;
export const ROUND_MS = ROUND_SECONDS * 1000;

export interface Stage {
  scale: number;
  points: number;
}

/** Tuned so Stage 1 shows a recognisable texture/colour patch, not a single blurry pixel. */
export const STAGES: Stage[] = [
  { scale: 4.2, points: 1000 },
  { scale: 2.8, points: 750 },
  { scale: 1.9, points: 500 },
  { scale: 1.35, points: 250 },
  { scale: 1.08, points: 100 },
];
export const REVEAL_SCALE = 1;
export const MAX_STAGES = STAGES.length;

export type Mark = "wrong" | "skip" | "hit";

export function puzzleNumber(dateKey: string): number {
  return Math.max(1, daysBetween(LAUNCH_DATE, dateKey) + 1);
}

function seededShuffle<T>(list: T[], seed: string): T[] {
  const rng = mulberry32(hashString(seed));
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Deterministic daily set: every visitor gets the same 5 albums for a UTC date, one per
 * difficulty tier, so Round 1 is a mainstream classic and Round 5 a cult favourite.
 * An album pinned to the date (`date` field) takes its tier's slot. Otherwise each tier
 * cycles through its albums in a seeded order (no repeats until the tier runs out).
 */
export function puzzlesForDate(dateKey: string, pool: AlbumPuzzle[] = puzzles): AlbumPuzzle[] {
  const used = new Set<string>();
  return TIERS.map((tier) => {
    const pick = pickForTier(pool, tier, dateKey, used);
    used.add(pick.id);
    return pick;
  });
}

export const TIERS = [1, 2, 3, 4, 5] as const;
export const TIER_NAMES = ["Mainstream classic", "Well-known hit", "Fan favourite", "Deep cut", "Cult classic"];

/**
 * Each tier cycles through its albums in a seeded order, so an album can't come back
 * until the rest of its tier has had a turn (and never on two days in a row).
 */
function cycleOrder(free: AlbumPuzzle[], tier: number, cycle: number): AlbumPuzzle[] {
  const order = seededShuffle(free, `tier${tier}:cycle${cycle}`);
  const prevLast = seededShuffle(free, `tier${tier}:cycle${cycle - 1}`).at(-1);
  if (order.length > 1 && order[0] === prevLast) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

function pickForTier(pool: AlbumPuzzle[], tier: number, dateKey: string, used: Set<string>): AlbumPuzzle {
  const pinned = pool.find((p) => p.date === dateKey && p.difficulty === tier && !used.has(p.id));
  if (pinned) return pinned;
  const free = pool.filter((p) => p.difficulty === tier && !p.date && !used.has(p.id));
  if (free.length) {
    const day = daysBetween(LAUNCH_DATE, dateKey);
    const n = free.length;
    const cycle = Math.floor(day / n);
    return cycleOrder(free, tier, cycle)[day - cycle * n];
  }
  // Tier is empty (custom data): borrow the nearest-difficulty album not already used.
  const spare = seededShuffle(
    pool.filter((p) => !used.has(p.id)),
    `spare${tier}:${dateKey}`,
  ).sort((a, b) => Math.abs(a.difficulty - tier) - Math.abs(b.difficulty - tier));
  return spare[0] ?? pool[0];
}

export const albumAnswers = (p: AlbumPuzzle) => [p.album, ...(p.albumAliases ?? [])];

/**
 * Other real albums and artists: a guess that exactly names one of these is never
 * fuzzy-accepted (so typing an artist, even this album's own artist, is just wrong).
 */
export function otherNamesFor(p: AlbumPuzzle): Set<string> {
  const mine = new Set(albumAnswers(p).map(compact));
  const all = catalog.flatMap((c) => [compact(c.album), compact(c.artist)]);
  return new Set(all.filter((t) => !mine.has(t)));
}

export const decadeOf = (year: number) => `${Math.floor(year / 10) * 10}s`;

export function pointsFor(stage: number): number {
  return STAGES[stage].points;
}

/** 84_300 → "1:24.3" (tie-breaker clock shown on results and the share card). */
export function formatTime(ms: number): string {
  const tenths = Math.max(0, Math.round(ms / 100));
  const m = Math.floor(tenths / 600);
  const sec = ((tenths % 600) / 10).toFixed(1);
  return m ? `${m}:${sec.padStart(4, "0")}` : `${sec}s`;
}

export interface Badge {
  title: string;
  subtitle: string;
}

export function badgeForTotal(total: number, solved: number): Badge {
  const tiers: [number, string][] = [
    [4500, "Perfect Pitch"],
    [3500, "Crate Digger"],
    [2500, "Liner Notes Reader"],
    [1500, "Casual Listener"],
    [1, "Shuffle Mode"],
  ];
  const title = tiers.find(([min]) => total >= min)?.[1] ?? "Needle Drop";
  return { title, subtitle: `${solved} of ${ROUNDS} covers named` };
}

/** Hype callout shown above a solved album, by zoom stage. */
export interface Rank {
  title: string;
  tone: "gold" | "emerald" | "blue" | "silver";
}
export function rankFor(stage: number): Rank {
  if (stage <= 0) return { title: "GODLIKE • EAGLE EYE", tone: "gold" };
  if (stage === 1) return { title: "SHARP • FIRST LISTEN", tone: "emerald" };
  if (stage === 2) return { title: "CLEAN • SOLID PULL", tone: "blue" };
  return { title: "CLUTCH • JUST IN TIME", tone: "silver" };
}

/** Round outcome tone used by the stepper, share grid and breakdowns. */
export type Tone = "great" | "ok" | "artist" | "miss";
export function toneFor(r: { solvedStage: number | null; matchedBy?: "album" | "artist" }): Tone {
  if (r.solvedStage === null) return "miss";
  if (r.matchedBy === "artist") return "artist";
  return r.solvedStage <= 1 ? "great" : "ok";
}

/**
 * Simulated per-round distribution (percent per outcome: zoom 1–5 + missed), seeded by
 * date + album so it's identical for everyone and feels alive from day one.
 */
export function roundDistribution(dateKey: string, p: AlbumPuzzle): number[] {
  const rng = mulberry32(hashString(`crowd:${dateKey}:${p.id}`));
  const base = [19, 31, 27, 13, 6, 4];
  const skew = 1 + ((p.difficulty ?? 3) - 3) * 0.28; // 1 skews early, 5 skews late
  const raw = base.map((v, i) => v * (0.7 + rng() * 0.6) * Math.pow(skew, i - 2.5));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => (v / total) * 100);
}

function gauss(rng: () => number): number {
  const u = Math.max(1e-9, rng());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}
function phi(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

export const TOTAL_BUCKETS = [
  { min: 4000, label: "4,000+" },
  { min: 3000, label: "3,000+" },
  { min: 2000, label: "2,000+" },
  { min: 1000, label: "1,000+" },
  { min: 0, label: "< 1,000" },
];

export interface CrowdTotals {
  buckets: number[];
  sample: number[];
}

/**
 * Simulates today's crowd for the whole 5-round run (4,000 virtual players whose skill
 * carries across rounds). Swap for a real API later.
 */
export function crowdTotals(dateKey: string, set: AlbumPuzzle[], players = 4000): CrowdTotals {
  const rng = mulberry32(hashString(`crowd-total:${dateKey}`));
  const cdfs = set.map((p) => {
    let acc = 0;
    return roundDistribution(dateKey, p).map((v) => (acc += v / 100));
  });
  const rho = 0.6;
  const sample: number[] = [];
  for (let i = 0; i < players; i++) {
    const skill = gauss(rng);
    let total = 0;
    for (const cdf of cdfs) {
      const u = phi(rho * skill + Math.sqrt(1 - rho * rho) * gauss(rng));
      const idx = cdf.findIndex((c) => u <= c);
      if (idx >= 0 && idx < MAX_STAGES) total += pointsFor(idx);
    }
    sample.push(total);
  }
  sample.sort((a, b) => a - b);
  const counts = TOTAL_BUCKETS.map(() => 0);
  for (const t of sample) counts[TOTAL_BUCKETS.findIndex((b) => t >= b.min)]++;
  return { buckets: largestRemainder(counts.map((c) => (c / players) * 100)), sample };
}

function largestRemainder(exact: number[]): number[] {
  const floored = exact.map(Math.floor);
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);
  exact
    .map((v, i) => ({ i, r: v - Math.floor(v) }))
    .sort((a, b) => b.r - a.r)
    .forEach(({ i }) => {
      if (remainder-- > 0) floored[i]++;
    });
  return floored;
}

/** % of simulated players this total beat (strictly lower + half of ties). */
export function percentileBeat(sample: number[], total: number): number {
  let lower = 0;
  let ties = 0;
  for (const t of sample) {
    if (t < total) lower++;
    else if (t === total) ties++;
  }
  return Math.min(99, Math.max(0, Math.round(((lower + ties / 2) / sample.length) * 100)));
}

const TONE_SQUARE: Record<Tone, string> = { great: "🟩", ok: "🟨", artist: "🟦", miss: "🟥" };
const KEYCAP = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];

export function shareText(opts: {
  dateKey: string;
  rounds: { solvedStage: number | null; matchedBy?: "album" | "artist" }[];
  total: number;
  beat: number;
  timeMs: number;
}): string {
  const { dateKey, rounds, total, beat, timeMs } = opts;
  const squares = rounds.map((r) => TONE_SQUARE[toneFor(r)]).join(" ");
  const zooms = rounds.map((r) => (r.solvedStage === null ? "❌" : KEYCAP[r.solvedStage])).join(" ");
  const fmt = (n: number) => n.toLocaleString("en-US");
  return `FRAME #${puzzleNumber(dateKey)} 💿 ${fmt(total)}/${fmt(MAX_TOTAL)}\n🎵 ${squares}\n🔎 ${zooms}\n⏱️ ${formatTime(timeMs)}\nTop ${Math.max(1, 100 - beat)}%`;
}

if (process.env.NODE_ENV !== "production") {
  const titles = new Set(catalog.map((c) => `${c.album}|${c.artist}`));
  for (const p of puzzles) {
    if (!titles.has(`${p.album}|${p.artist}`)) console.warn(`[FRAME] Album "${p.id}" is missing from catalog.ts`);
  }
}
