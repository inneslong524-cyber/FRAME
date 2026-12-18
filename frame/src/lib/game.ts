import { puzzles, type AlbumPuzzle } from "@/data/puzzles";
import { catalog } from "@/data/catalog";
import { addDays, daysBetween } from "./date";
import { compact } from "./fuzzy";

/** Day #1 of Groovle. Puzzle numbers count up from here. */
export const LAUNCH_DATE = "2026-12-16";

export const ROUNDS = 5;
export const MAX_ROUND_SCORE = 1000;
export const MAX_TOTAL = ROUNDS * MAX_ROUND_SCORE;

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

export const TIERS = [1, 2, 3, 4, 5] as const;
export const TIER_NAMES = ["Mainstream classic", "Well-known hit", "Fan favourite", "Deep cut", "Cult classic"];

/** Sets already played before the no-repeat schedule began; frozen so history never changes. */
const PLAYED: Record<string, string[]> = {
  "2026-12-16": ["nevermind", "ram", "blonde", "miseducation", "loveless"],
  "2026-12-17": ["thriller", "brat", "tpab", "in-rainbows", "endtroducing"],
  "2026-12-18": ["abbey-road", "21", "mbdtf", "currents", "saw-85-92"],
};
const SCHEDULE_START = "2026-12-19";

/**
 * Deterministic daily set, one album per difficulty tier (Round 1 = mainstream classic …
 * Round 5 = cult classic). An album is NEVER shown twice: each tier is a queue in the order
 * the albums appear in puzzles.ts, and day N of the schedule takes the Nth unused album of
 * each tier. New albums added to the END of puzzles.ts join the back of their tier's queue,
 * so days that are already scheduled never change. An album with a `date` is held back for
 * that day and takes its tier's slot.
 *
 * Returns null when a tier's queue has run out: the game then says new covers are coming
 * instead of repeating one. See `scheduleRunsUntil()`.
 */
export function puzzlesForDate(dateKey: string, pool: AlbumPuzzle[] = puzzles): AlbumPuzzle[] | null {
  const byId = new Map(pool.map((p) => [p.id, p]));
  const played = PLAYED[dateKey];
  if (played) {
    const set = played.map((id) => byId.get(id));
    return set.every(Boolean) ? (set as AlbumPuzzle[]) : null;
  }
  if (dateKey < SCHEDULE_START) return null;
  const day = daysBetween(SCHEDULE_START, dateKey);
  const usedEarly = new Set(Object.values(PLAYED).flat());
  const set: AlbumPuzzle[] = [];
  for (const tier of TIERS) {
    const pinned = pool.find((p) => p.date === dateKey && p.difficulty === tier);
    if (pinned) {
      set.push(pinned);
      continue;
    }
    const pinnedBefore = pool.filter((p) => p.difficulty === tier && p.date && p.date >= SCHEDULE_START && p.date < dateKey).length;
    const queue = pool.filter((p) => p.difficulty === tier && !p.date && !usedEarly.has(p.id));
    const pick = queue[day - pinnedBefore];
    if (!pick) return null;
    set.push(pick);
  }
  return set;
}

/** The last date that has a full, never-repeating set with the current albums. */
export function scheduleRunsUntil(pool: AlbumPuzzle[] = puzzles): string {
  const usedEarly = new Set(Object.values(PLAYED).flat());
  const days = Math.min(
    ...TIERS.map((t) => pool.filter((p) => p.difficulty === t && !p.date && !usedEarly.has(p.id)).length),
  );
  return addDays(SCHEDULE_START, days - 1);
}

export const albumAnswers = (p: AlbumPuzzle) => [p.album, ...(p.albumAliases ?? [])];

/**
 * Other real albums and artists: a guess that exactly names one of these is never
 * fuzzy-accepted (so typing an artist, even this album's own artist, is just wrong).
 */
export function otherNamesFor(p: AlbumPuzzle): Set<string> {
  const mine = new Set(albumAnswers(p).map(compact));
  const all = [...catalog, ...puzzles].flatMap((c) => [compact(c.album), compact(c.artist)]);
  return new Set(all.filter((t) => !mine.has(t)));
}

export const decadeOf = (year: number) => `${Math.floor(year / 10) * 10}s`;

export function pointsFor(stage: number): number {
  return STAGES[stage].points;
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

export const TOTAL_BUCKETS = [
  { min: 4000, label: "4,000+" },
  { min: 3000, label: "3,000+" },
  { min: 2000, label: "2,000+" },
  { min: 1000, label: "1,000+" },
  { min: 0, label: "< 1,000" },
];

/** Total score for a finished run, from each round's solved zoom (null = missed). */
export function totalFromStages(stages: (number | null)[]): number {
  return stages.reduce<number>((a, s) => a + (s === null ? 0 : pointsFor(s)), 0);
}

/** Real results for one day, as returned by /api/results: total score → number of players. */
export interface DayResults {
  date: string;
  players: number;
  totals: Record<string, number>;
}

export interface Comparison {
  players: number;
  /** % of players per TOTAL_BUCKETS row (rounded to add up to 100) */
  buckets: number[];
  /** % of the *other* players you beat (ties count half); null when you're the only one */
  beat: number | null;
  /** 1-based position among all players (players on the same total share a position) */
  rank: number;
}

export function compareTo(results: DayResults, total: number): Comparison {
  const entries = Object.entries(results.totals).map(([t, n]) => [Number(t), n] as const);
  const players = entries.reduce((a, [, n]) => a + n, 0);
  const counts = TOTAL_BUCKETS.map(() => 0);
  for (const [t, n] of entries) counts[TOTAL_BUCKETS.findIndex((b) => t >= b.min)] += n;
  const lower = entries.filter(([t]) => t < total).reduce((a, [, n]) => a + n, 0);
  const higher = entries.filter(([t]) => t > total).reduce((a, [, n]) => a + n, 0);
  const ties = Math.max(0, players - lower - higher - 1); // others on my total
  const others = players - 1;
  return {
    players,
    buckets: players ? largestRemainder(counts.map((c) => (c / players) * 100)) : counts,
    beat: others > 0 ? Math.round(((lower + ties / 2) / others) * 100) : null,
    rank: higher + 1,
  };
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

const TONE_SQUARE: Record<Tone, string> = { great: "🟩", ok: "🟨", artist: "🟦", miss: "🟥" };
const KEYCAP = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];

export function shareText(opts: {
  dateKey: string;
  rounds: { solvedStage: number | null; matchedBy?: "album" | "artist" }[];
  total: number;
  /** leaderboard position, when it has loaded */
  place: { rank: number; players: number } | null;
}): string {
  const { dateKey, rounds, total, place } = opts;
  const squares = rounds.map((r) => TONE_SQUARE[toneFor(r)]).join(" ");
  const zooms = rounds.map((r) => (r.solvedStage === null ? "❌" : KEYCAP[r.solvedStage])).join(" ");
  const fmt = (n: number) => n.toLocaleString("en-US");
  return `Groovle #${puzzleNumber(dateKey)} 💿 ${fmt(total)}/${fmt(MAX_TOTAL)}\n🎵 ${squares}\n🔎 ${zooms}${place ? `\n🏆 #${fmt(place.rank)} of ${fmt(place.players)} today` : ""}`;
}

if (process.env.NODE_ENV !== "production") {
  const ids = new Set<string>();
  for (const p of puzzles) {
    if (ids.has(p.id)) console.warn(`[Groovle] Duplicate album id "${p.id}" in puzzles.ts`);
    ids.add(p.id);
  }
  console.info(`[Groovle] Never-repeating schedule runs until ${scheduleRunsUntil()}. Add albums to puzzles.ts to extend it.`);
}
