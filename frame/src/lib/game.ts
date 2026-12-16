import { puzzles, type Puzzle } from "@/data/puzzles";
import { catalog } from "@/data/catalog";
import { daysBetween } from "./date";
import { compact } from "./fuzzy";
import { hashString, mulberry32 } from "./rng";

/** Day #1 of FRAME. Puzzle numbers count up from here. */
export const LAUNCH_DATE = "2026-12-16";

export const ROUNDS = 5;
export const MAX_ROUND_SCORE = 1000;
export const MAX_TOTAL = ROUNDS * MAX_ROUND_SCORE;

export interface Stage {
  scale: number;
  points: number;
  label: string;
}

export const STAGES: Stage[] = [
  { scale: 6, points: 1000, label: "Macro" },
  { scale: 3.8, points: 750, label: "Close" },
  { scale: 2.2, points: 500, label: "Mid" },
  { scale: 1.4, points: 250, label: "Wide" },
  { scale: 1.1, points: 100, label: "Full" },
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
 * Deterministic daily set: every visitor gets the same 5 distinct puzzles for a UTC date.
 * Puzzles pinned to the date come first; the rest are a seeded draw from the pool that
 * always includes at least one album and one film (when the pool has them), and avoids
 * repeating anything from the previous day.
 */
export function puzzlesForDate(dateKey: string, pool: Puzzle[] = puzzles): Puzzle[] {
  const pinned = pool.filter((p) => p.date === dateKey);
  const free = pool.filter((p) => !p.date);
  const yesterday = new Date(Date.parse(`${dateKey}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const prevIds = new Set(free.length >= ROUNDS * 2 ? drawFrom(free, yesterday, []).map((p) => p.id) : []);
  const fresh = free.filter((p) => !prevIds.has(p.id));
  const set = drawFrom(fresh.length >= ROUNDS ? fresh : free, dateKey, pinned);
  return seededShuffle(set, `order:${dateKey}`);
}

function drawFrom(pool: Puzzle[], dateKey: string, pinned: Puzzle[]): Puzzle[] {
  const shuffled = seededShuffle(pool, `set:${dateKey}`);
  const chosen: Puzzle[] = [...pinned].slice(0, ROUNDS);
  for (const kind of ["album", "film"] as const) {
    if (chosen.length < ROUNDS && !chosen.some((p) => p.kind === kind)) {
      const pick = shuffled.find((p) => p.kind === kind && !chosen.includes(p));
      if (pick) chosen.push(pick);
    }
  }
  for (const p of shuffled) {
    if (chosen.length >= ROUNDS) break;
    if (!chosen.includes(p)) chosen.push(p);
  }
  return chosen;
}

export function answersFor(p: Puzzle): string[] {
  return [p.answer, ...(p.aliases ?? [])];
}

/** Catalog titles that are *not* this puzzle's answer, used to refuse fuzzy matches onto a different real title. */
export function otherTitlesFor(p: Puzzle): Set<string> {
  const mine = new Set(answersFor(p).map(compact));
  return new Set(catalog.map((c) => compact(c.title)).filter((t) => !mine.has(t)));
}

/** "Fritz Lang" → "F. L." ; "Buster Keaton & Clyde Bruckman" → "B. K. & C. B." */
export function initialsOf(name: string): string {
  return name
    .split(/\s*&\s*/)
    .map((part) =>
      part
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => `${w.replace(/[^A-Za-zÀ-ÿ]/g, "").charAt(0).toUpperCase()}.`)
        .filter((w) => w !== ".")
        .join(" "),
    )
    .join(" & ");
}

export interface Badge {
  title: string;
  subtitle: string;
}

export function badgeForTotal(total: number, solved: number): Badge {
  const tiers: [number, string][] = [
    [4500, "Eagle Eye"],
    [3500, "Sharp Shooter"],
    [2500, "Keen Lens"],
    [1500, "Steady Focus"],
    [1, "Soft Focus"],
  ];
  const title = tiers.find(([min]) => total >= min)?.[1] ?? "Out of Focus";
  return { title, subtitle: `${solved} of ${ROUNDS} frames named` };
}

/** Round outcome tone used by the stepper, share grid and breakdowns. */
export type Tone = "great" | "ok" | "miss";
export function toneFor(solvedStage: number | null): Tone {
  if (solvedStage === null) return "miss";
  return solvedStage <= 1 ? "great" : "ok";
}

/**
 * Simulated per-round distribution (percent per outcome: zoom 1–5 + missed), seeded by
 * date + puzzle so it's identical for everyone and feels alive from day one.
 */
export function roundDistribution(dateKey: string, p: Puzzle): number[] {
  const rng = mulberry32(hashString(`crowd:${dateKey}:${p.id}`));
  const base = [19, 31, 27, 13, 6, 4];
  const skew = 1 + (p.difficulty - 3) * 0.28; // 1 skews early, 5 skews late
  const raw = base.map((v, i) => v * (0.7 + rng() * 0.6) * Math.pow(skew, i - 2.5));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => (v / total) * 100);
}

/** Box–Muller normal from a uniform RNG. */
function gauss(rng: () => number): number {
  const u = Math.max(1e-9, rng());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}
/** Standard normal CDF (Abramowitz–Stegun). */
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
  buckets: number[]; // percent per TOTAL_BUCKETS row
  sample: number[]; // sorted simulated totals
}

/**
 * Simulates today's crowd for the whole 5-round run: each virtual player has a skill
 * level that correlates their rounds (good players tend to be good all day).
 * Swap for a real API once there's a backend.
 */
export function crowdTotals(dateKey: string, set: Puzzle[], players = 4000): CrowdTotals {
  const rng = mulberry32(hashString(`crowd-total:${dateKey}`));
  const cdfs = set.map((p) => {
    const d = roundDistribution(dateKey, p);
    let acc = 0;
    return d.map((v) => (acc += v / 100));
  });
  const points = [...STAGES.map((s) => s.points), 0];
  const rho = 0.6;
  const sample: number[] = [];
  for (let i = 0; i < players; i++) {
    const skill = gauss(rng);
    let total = 0;
    for (const cdf of cdfs) {
      const u = phi(rho * skill + Math.sqrt(1 - rho * rho) * gauss(rng));
      const idx = cdf.findIndex((c) => u <= c);
      total += points[idx === -1 ? points.length - 1 : idx];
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

const TONE_SQUARE: Record<Tone, string> = { great: "🟩", ok: "🟨", miss: "🟥" };
const KEYCAP = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];

export function shareText(opts: { dateKey: string; rounds: { solvedStage: number | null }[]; total: number; beat: number }): string {
  const { dateKey, rounds, total, beat } = opts;
  const squares = rounds.map((r) => TONE_SQUARE[toneFor(r.solvedStage)]).join(" ");
  const zooms = rounds.map((r) => (r.solvedStage === null ? "❌" : KEYCAP[r.solvedStage])).join(" ");
  return `FRAME #${puzzleNumber(dateKey)} 🎬 ${total.toLocaleString("en-US")}/${MAX_TOTAL.toLocaleString("en-US")}\n${squares}\n${zooms}\nTop ${Math.max(1, 100 - beat)}%`;
}

if (process.env.NODE_ENV !== "production") {
  const titles = new Set(catalog.map((c) => c.title));
  for (const p of puzzles) {
    if (!titles.has(p.answer)) console.warn(`[FRAME] Puzzle "${p.id}" answer is missing from catalog.ts`);
  }
}
