import type { Puzzle } from "@/data/puzzles";
import { hashString } from "./rng";

/** Generated stand-in used only if every image URL fails. */
export function placeholderFor(p: Puzzle): string {
  const h = hashString(p.id) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><radialGradient id="g" cx="${p.focalX}%" cy="${p.focalY}%" r="80%"><stop offset="0" stop-color="hsl(${h},70%,62%)"/><stop offset=".45" stop-color="hsl(${(h + 40) % 360},55%,32%)"/><stop offset="1" stop-color="#0A0A0B"/></radialGradient></defs><rect width="800" height="800" fill="url(#g)"/><g fill="none" stroke="rgba(255,255,255,.12)">${Array.from({ length: 14 }, (_, i) => `<circle cx="${p.focalX * 8}" cy="${p.focalY * 8}" r="${30 + i * 38}"/>`).join("")}</g><text x="400" y="770" text-anchor="middle" font-family="system-ui" font-size="22" fill="rgba(255,255,255,.35)">image unavailable · ${p.year}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function sourcesFor(p: Puzzle): string[] {
  return [p.image, ...(p.fallbacks ?? []), placeholderFor(p)];
}

/** Deterministic fallback tint when the image can't be sampled. */
export function tintFor(p: Puzzle): string {
  return p.tint ?? `hsl(${hashString(p.id) % 360} 60% 50%)`;
}
