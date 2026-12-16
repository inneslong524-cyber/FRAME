import type { AlbumPuzzle } from "@/data/puzzles";
import { normalize } from "./fuzzy";
import { hashString } from "./rng";

export interface Artwork {
  url: string;
  link?: string; // Apple Music page, when found via iTunes
}

const CACHE_KEY = "frame:artwork:v1";
const memory = new Map<string, Promise<Artwork | null>>();

function readCache(): Record<string, Artwork> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") as Record<string, Artwork>;
  } catch {
    return {};
  }
}
function writeCache(term: string, art: Artwork) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [term]: art }));
  } catch {
    /* ignore */
  }
}

interface ItunesResult {
  collectionName: string;
  artistName: string;
  artworkUrl100?: string;
  collectionViewUrl?: string;
}

/** CORS fetch first; JSONP fallback (the iTunes Search API documents JSONP via `callback`). */
async function itunesSearch(term: string): Promise<ItunesResult[]> {
  const url = `https://itunes.apple.com/search?media=music&entity=album&limit=10&term=${encodeURIComponent(term)}`;
  try {
    const res = await fetch(url);
    if (res.ok) return ((await res.json()) as { results: ItunesResult[] }).results ?? [];
  } catch {
    /* fall through to JSONP */
  }
  return new Promise((resolve) => {
    const cb = `__frameItunes${hashString(term + Date.now())}`;
    const script = document.createElement("script");
    const w = window as unknown as Record<string, unknown>;
    const done = (results: ItunesResult[]) => {
      delete w[cb];
      script.remove();
      resolve(results);
    };
    w[cb] = (data: { results?: ItunesResult[] }) => done(data.results ?? []);
    script.onerror = () => done([]);
    script.src = `${url}&callback=${cb}`;
    document.head.appendChild(script);
    setTimeout(() => w[cb] && done([]), 8000);
  });
}

async function lookup(p: AlbumPuzzle, term: string): Promise<Artwork | null> {
  const cached = readCache()[term];
  if (cached) return cached;
  const results = await itunesSearch(term);
  const album = normalize(p.album);
  const artist = normalize(p.artist);
  const pick =
    results.find((r) => normalize(r.collectionName) === album && normalize(r.artistName).includes(artist)) ??
    results.find((r) => normalize(r.collectionName).startsWith(album) && normalize(r.artistName).includes(artist)) ??
    results.find((r) => normalize(r.artistName).includes(artist)) ??
    results[0];
  if (!pick?.artworkUrl100) return null;
  const art = { url: pick.artworkUrl100.replace(/\/\d+x\d+bb\./, "/1200x1200bb."), link: pick.collectionViewUrl };
  writeCache(term, art);
  return art;
}

/** Resolves `imageUrl` (direct URL or `itunes:<term>`) to a displayable cover. */
export function resolveArtwork(p: AlbumPuzzle): Promise<Artwork | null> {
  if (!p.imageUrl.startsWith("itunes:")) return Promise.resolve(p.imageUrl ? { url: p.imageUrl } : null);
  const term = p.imageUrl.slice("itunes:".length);
  if (!memory.has(term)) memory.set(term, lookup(p, term).catch(() => null));
  return memory.get(term)!;
}

/** Generated vinyl-sleeve stand-in used when artwork can't be loaded. */
export function placeholderFor(p: AlbumPuzzle): string {
  const tint = p.tint ?? `hsl(${hashString(p.id) % 360} 60% 50%)`;
  const cx = p.focalX * 8;
  const cy = p.focalY * 8;
  const grooves = Array.from({ length: 18 }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${24 + i * 30}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><radialGradient id="g" cx="${p.focalX}%" cy="${p.focalY}%" r="85%"><stop offset="0" stop-color="${tint}"/><stop offset=".55" stop-color="${tint}" stop-opacity=".45"/><stop offset="1" stop-color="#0A0A0B"/></radialGradient></defs><rect width="800" height="800" fill="#0A0A0B"/><rect width="800" height="800" fill="url(#g)"/><g fill="none" stroke="rgba(255,255,255,.10)">${grooves}</g><text x="400" y="770" text-anchor="middle" font-family="system-ui" font-size="22" fill="rgba(255,255,255,.4)">cover unavailable · ${p.year}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function tintFor(p: AlbumPuzzle): string {
  return p.tint ?? `hsl(${hashString(p.id) % 360} 60% 50%)`;
}
