import type { CatalogEntry } from "@/data/catalog";

/**
 * Canonical form for comparisons: lower-case, accents stripped, "&" → "and",
 * punctuation removed (so "Spider-Man" → "spider man"), leading "The/A/An" dropped.
 */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(the|a|an) /, "");
}

/** Spaces removed too, so "spiderman" == "spider-man" and "dark sideofthemoon" still matches. */
export const compact = (s: string) => normalize(s).replace(/ /g, "");

/** Optimal-string-alignment distance (Levenshtein + adjacent transpositions = 1 typo). */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

/** Typos allowed for a title: 1 for titles of up to 6 characters, 2 for longer ones. */
export const typoAllowance = (len: number) => (len <= 6 ? 1 : 2);

// ---------------------------------------------------------------------------
// Autocomplete
// ---------------------------------------------------------------------------

export interface SearchIndexEntry extends CatalogEntry {
  nTitle: string;
  cTitle: string;
  words: string[];
  nCreator: string;
}

export function buildIndex(entries: CatalogEntry[]): SearchIndexEntry[] {
  return entries.map((e) => {
    const nTitle = normalize(e.title);
    return { ...e, nTitle, cTitle: nTitle.replace(/ /g, ""), words: nTitle.split(" "), nCreator: normalize(e.creator) };
  });
}

const prefixBudget = (len: number) => (len <= 2 ? 0 : len <= 4 ? 1 : len <= 9 ? 2 : 3);

/** Lower is better; Infinity = no match. Exact/prefix hits rank above typo hits. */
function scoreTitle(q: string, qc: string, e: SearchIndexEntry): number {
  if (e.nTitle === q || e.cTitle === qc) return 0;
  if (e.nTitle.startsWith(q) || e.cTitle.startsWith(qc)) return 1 + (e.cTitle.length - qc.length) * 0.005;
  if (e.words.some((w) => w.startsWith(q))) return 2;
  if (e.nTitle.includes(q) || e.cTitle.includes(qc)) return 2.5;
  const qt = q.split(" ");
  if (qt.length > 1 && qt.every((t) => e.words.some((w) => w.startsWith(t)))) return 2.8;

  // Typo-tolerant: whole title, then the same-length prefix (user still typing), then single words.
  const whole = editDistance(qc, e.cTitle);
  if (whole <= typoAllowance(e.cTitle.length) + (e.cTitle.length > 14 ? 1 : 0)) return 3 + whole * 0.5;
  const pre = editDistance(qc, e.cTitle.slice(0, qc.length));
  if (pre <= prefixBudget(qc.length)) return 4 + pre * 0.5 + (e.cTitle.length - qc.length) * 0.003;
  if (q.length >= 4) {
    let best = Infinity;
    for (const w of e.words) best = Math.min(best, editDistance(q, w.slice(0, q.length + 1)), editDistance(q, w));
    if (best <= prefixBudget(q.length) - 1) return 6 + best;
  }
  return Infinity;
}

export function search(index: SearchIndexEntry[], query: string, limit = 6): SearchIndexEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const qc = q.replace(/ /g, "");
  return index
    .map((e) => {
      const creator = e.nCreator.startsWith(q) || e.nCreator.split(" ").some((w) => w.startsWith(q) && q.length >= 3) ? 3.5 : Infinity;
      return { e, s: Math.min(scoreTitle(q, qc, e), creator) };
    })
    .filter((r) => r.s !== Infinity)
    .sort((a, b) => a.s - b.s || a.e.title.length - b.e.title.length)
    .slice(0, limit)
    .map((r) => r.e);
}

// ---------------------------------------------------------------------------
// Answer checking
// ---------------------------------------------------------------------------

export interface GuessCheck {
  correct: boolean;
  /** true when accepted only thanks to typo tolerance ("Close enough!") */
  fuzzy: boolean;
}

/**
 * Forgiving answer check. Exact match after normalisation wins outright; otherwise
 * up to 1 typo (≤6 chars) or 2 typos (>6 chars) is accepted — unless the guess is
 * itself a *different* real title (so "The Godfather Part II" ≠ "The Godfather").
 */
export function checkGuess(guess: string, answers: string[], otherTitles: Set<string>): GuessCheck {
  const g = compact(guess);
  if (!g) return { correct: false, fuzzy: false };
  const targets = answers.map(compact);
  if (targets.includes(g)) return { correct: true, fuzzy: false };
  if (otherTitles.has(g)) return { correct: false, fuzzy: false };
  const ok = targets.some((t) => editDistance(g, t) <= typoAllowance(t.length));
  return { correct: ok, fuzzy: ok };
}
