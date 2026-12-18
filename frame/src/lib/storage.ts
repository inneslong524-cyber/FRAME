import { addDays } from "./date";
import type { Mark } from "./game";

const KEY = "frame:v2";
const LEGACY_KEY = "frame:v1";

export interface GuessEntry {
  text: string;
  /** "artist" only appears in saves from before guesses became album-only */
  result: "wrong" | "hit" | "artist" | "skip";
  matched?: string; // set when a typo was forgiven
}

export interface RoundRecord {
  puzzleId: string;
  marks: Mark[];
  guesses: GuessEntry[];
  status: "playing" | "won" | "lost";
  score: number;
  solvedStage: number | null;
  /** how the round was won ("artist" only in saves from before album-only guessing) */
  matchedBy?: "album" | "artist";
}

export interface DayRecord {
  puzzleIds: string[];
  rounds: RoundRecord[];
  /** index of the round on screen; equals rounds.length - 1 while revealing a finished round */
  active: number;
  status: "playing" | "done";
  total: number;
  /** true once this run has been sent to the shared leaderboard */
  submitted?: boolean;
}

const PLAYER_KEY = "frame:player";

/** Anonymous random ID for this browser, so the leaderboard counts each player once a day. */
export function playerId(): string {
  try {
    const existing = window.localStorage.getItem(PLAYER_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(PLAYER_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export interface SaveData {
  days: Record<string, DayRecord>;
}

/** Older one-round saves: finished days still count toward streaks. */
function migrate(): SaveData {
  const out: SaveData = { days: {} };
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return out;
    const legacy = JSON.parse(raw) as { days?: Record<string, { puzzleId: string; status: string; score: number; solvedStage: number | null; marks: Mark[] }> };
    const today = new Date().toISOString().slice(0, 10);
    for (const [date, r] of Object.entries(legacy.days ?? {})) {
      if (date === today || r.status === "playing") continue; // today's run starts fresh as 5 rounds
      out.days[date] = {
        puzzleIds: [r.puzzleId],
        rounds: [{ puzzleId: r.puzzleId, marks: r.marks ?? [], guesses: [], status: r.status === "won" ? "won" : "lost", score: r.score, solvedStage: r.solvedStage }],
        active: 0,
        status: "done",
        total: r.score,
      };
    }
  } catch {
    /* ignore */
  }
  return out;
}

export function load(): SaveData {
  if (typeof window === "undefined") return { days: {} };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const migrated = migrate();
      if (Object.keys(migrated.days).length) save(migrated);
      return migrated;
    }
    const parsed = JSON.parse(raw) as SaveData;
    return parsed && typeof parsed.days === "object" ? parsed : { days: {} };
  } catch {
    return { days: {} };
  }
}

export function save(data: SaveData) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked — the game still works for this session */
  }
}

export interface Stats {
  played: number;
  roundsPlayed: number;
  roundsWon: number;
  winPct: number;
  best: number;
  currentStreak: number;
  maxStreak: number;
  last7: { date: string; status: "done" | "missed" | "today"; total?: number }[];
}

export function computeStats(data: SaveData, today: string): Stats {
  const done = (d: string) => data.days[d]?.status === "done";
  const finished = Object.values(data.days).filter((r) => r.status === "done");
  const rounds = Object.values(data.days).flatMap((r) => r.rounds.filter((x) => x.status !== "playing"));
  const roundsWon = rounds.filter((r) => r.status === "won").length;

  // streak = consecutive days with a completed run, ending today (or yesterday if today is open)
  let cursor = done(today) ? today : addDays(today, -1);
  let currentStreak = 0;
  while (done(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  let maxStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of Object.keys(data.days).sort()) {
    if (!done(d)) continue;
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    prev = d;
    maxStreak = Math.max(maxStreak, run);
  }

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const r = data.days[date];
    if (r?.status === "done") return { date, status: "done" as const, total: r.total };
    return { date, status: date === today ? ("today" as const) : ("missed" as const) };
  });

  return {
    played: finished.length,
    roundsPlayed: rounds.length,
    roundsWon,
    winPct: rounds.length ? Math.round((roundsWon / rounds.length) * 100) : 0,
    best: finished.reduce((m, r) => Math.max(m, r.total), 0),
    currentStreak,
    maxStreak: Math.max(maxStreak, currentStreak),
    last7,
  };
}
