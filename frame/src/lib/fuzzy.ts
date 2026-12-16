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

/**
 * Typos allowed for a title: 1 for titles of up to 6 characters, 2 for longer ones.
 * Very short titles (≤3 characters, e.g. "21", "AM", "SOS") must be exact, otherwise
 * "22" or "AN" would count.
 */
export const typoAllowance = (len: number) => (len <= 3 ? 0 : len <= 6 ? 1 : 2);

// ---------------------------------------------------------------------------
// Autocomplete
// ---------------------------------------------------------------------------

export interface Suggestion {
  /** the album title that gets submitted as the guess */
  value: string;
}

export interface SearchIndexEntry extends Suggestion {
  nTitle: string;
  cTitle: string;
  words: string[];
}

/**
 * One row per distinct album title (artists are deliberately NOT searchable, so typing
 * "Kanye" lists nothing). `aliases` maps extra spellings, e.g. "MBDTF", to a real title.
 */
export function buildIndex(entries: CatalogEntry[], aliases: Record<string, string> = {}): SearchIndexEntry[] {
  const rows: SearchIndexEntry[] = [];
  const seen = new Set<string>();
  const add = (key: string, value: string) => {
    const nTitle = normalize(key);
    const cTitle = nTitle.replace(/ /g, "");
    if (!cTitle || seen.has(`${cTitle}|${value}`)) return;
    seen.add(`${cTitle}|${value}`);
    rows.push({ value, nTitle, cTitle, words: nTitle.split(" ") });
  };
  for (const e of entries) add(e.album, e.album);
  for (const [alias, title] of Object.entries(aliases)) add(alias, title);
  return rows;
}

const prefixBudget = (len: number) => (len <= 2 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : 3);

/** Lower is better; Infinity = no match. Exact/prefix hits rank above typo hits. */
function scoreTitle(q: string, qc: string, e: SearchIndexEntry): number {
  if (e.nTitle === q || e.cTitle === qc) return 0;
  if (e.nTitle.startsWith(q) || e.cTitle.startsWith(qc)) return 1 + (e.cTitle.length - qc.length) * 0.005;
  if (e.words.some((w) => w.startsWith(q))) return 2;
  if (q.length >= 2 && (e.nTitle.includes(q) || e.cTitle.includes(qc))) return 2.5;
  const qt = q.split(" ");
  if (qt.length > 1 && qt.every((t) => e.words.some((w) => w.startsWith(t)))) return 2.8;

  // Typo-tolerant: whole title, then the same-length prefix (still typing), then single words.
  if (qc.length < 4) return Infinity;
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
      return { e, s: scoreTitle(q, qc, e) };
    })
    .filter((r) => r.s !== Infinity)
    .sort((a, b) => a.s - b.s || a.e.value.length - b.e.value.length)
    .filter((r, i, all) => all.findIndex((x) => x.e.value === r.e.value) === i) // alias + title → one row
    .slice(0, limit)
    .map((r) => r.e);
}

// ---------------------------------------------------------------------------
// Answer checking
// ---------------------------------------------------------------------------

export interface GuessCheck {
  /** true when the guess names the album (title or alias) */
  correct: boolean;
  /** true when accepted only thanks to typo tolerance ("Spelling corrected → …") */
  fuzzy: boolean;
}

/**
 * Forgiving, album-only answer check. Case, accents, punctuation, "&"/"and" and a leading
 * "The/A/An" are ignored. Then up to 1 typo (titles of ≤6 characters) or 2 typos (longer)
 * are forgiven — a wrong, missing, extra or swapped letter each count as one — unless the
 * guess is itself a *different* real album or an artist name from the catalog.
 */
export function checkGuess(guess: string, albums: string[], others: Set<string>): GuessCheck {
  const g = compact(guess);
  if (!g) return { correct: false, fuzzy: false };
  const t = albums.map(compact);
  if (t.includes(g)) return { correct: true, fuzzy: false };
  if (others.has(g)) return { correct: false, fuzzy: false };
  // all-digit titles ("1989") must be exact: "1988" is a different number, not a typo
  const fuzzy = t.some((x) => !/^\d+$/.test(x) && editDistance(g, x) <= typoAllowance(x.length));
  return { correct: fuzzy, fuzzy };
}
