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

export interface Suggestion {
  type: "album" | "artist";
  /** what gets submitted as the guess */
  value: string;
  /** secondary line: artist for albums, album count for artists */
  detail: string;
}

export interface SearchIndexEntry extends Suggestion {
  nTitle: string;
  cTitle: string;
  words: string[];
  nArtist: string;
}

/** One row per album plus one row per distinct artist. */
export function buildIndex(entries: CatalogEntry[]): SearchIndexEntry[] {
  const rows: SearchIndexEntry[] = [];
  const counts = new Map<string, { name: string; n: number }>();
  for (const e of entries) {
    const nTitle = normalize(e.album);
    rows.push({ type: "album", value: e.album, detail: `${e.artist} · ${e.year}`, nTitle, cTitle: nTitle.replace(/ /g, ""), words: nTitle.split(" "), nArtist: normalize(e.artist) });
    const key = normalize(e.artist);
    const c = counts.get(key);
    counts.set(key, { name: c?.name ?? e.artist, n: (c?.n ?? 0) + 1 });
  }
  for (const [key, { name, n }] of counts) {
    rows.push({ type: "artist", value: name, detail: `Artist · ${n} album${n === 1 ? "" : "s"}`, nTitle: key, cTitle: key.replace(/ /g, ""), words: key.split(" "), nArtist: key });
  }
  return rows;
}

const prefixBudget = (len: number) => (len <= 2 ? 0 : len <= 4 ? 1 : len <= 9 ? 2 : 3);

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
      let s = scoreTitle(q, qc, e);
      // albums by a matching artist surface just below the artist row itself
      if (e.type === "album" && s === Infinity && q.length >= 3 && (e.nArtist.startsWith(q) || e.nArtist.split(" ").some((w) => w.startsWith(q)))) s = 3.6;
      if (e.type === "artist") s -= 0.05; // artist row wins ties, e.g. "Weezer" artist above "Weezer" album
      return { e, s };
    })
    .filter((r) => r.s !== Infinity)
    .sort((a, b) => a.s - b.s || a.e.value.length - b.e.value.length)
    .slice(0, limit)
    .map((r) => r.e);
}

// ---------------------------------------------------------------------------
// Answer checking
// ---------------------------------------------------------------------------

export interface GuessCheck {
  /** "album" = full points, "artist" = partial credit, null = wrong */
  match: "album" | "artist" | null;
  /** true when accepted only thanks to typo tolerance ("Close enough!") */
  fuzzy: boolean;
}

function closeTo(g: string, targets: string[], others: Set<string>): "exact" | "fuzzy" | null {
  const t = targets.map(compact);
  if (t.includes(g)) return "exact";
  if (others.has(g)) return null;
  return t.some((x) => editDistance(g, x) <= typoAllowance(x.length)) ? "fuzzy" : null;
}

/**
 * Forgiving answer check. The album title (or an alias) earns full credit; the artist
 * earns partial credit. Up to 1 typo (≤6 chars) or 2 typos (>6 chars) are forgiven,
 * unless the guess is itself a *different* real album/artist from the catalog.
 */
export function checkGuess(guess: string, albums: string[], artists: string[], others: Set<string>): GuessCheck {
  const g = compact(guess);
  if (!g) return { match: null, fuzzy: false };
  const a = closeTo(g, albums, others);
  if (a) return { match: "album", fuzzy: a === "fuzzy" };
  const r = closeTo(g, artists, others);
  if (r) return { match: "artist", fuzzy: r === "fuzzy" };
  return { match: null, fuzzy: false };
}
