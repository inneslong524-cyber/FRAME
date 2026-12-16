# FRAME — Daily Album Cover Challenge

Five iconic album covers a day. Each starts as a 4.2× close-up; every wrong guess or skip pulls the lens back
(4.2× → 2.8× → 1.9× → 1.35× → 1.08× → full sleeve). Name the album for full points, or just the artist for 75%.
Up to 1,000 points a round, 5,000 a day.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (also type-checks)
```

## Adding albums

Everything lives in **`src/data/puzzles.ts`** — the comment block at the top walks through it. In short:

- `imageUrl: itunes("Album Artist")` fetches the official 1200×1200 cover from Apple's iTunes Search API at runtime
  (cached in localStorage), or paste any direct image URL, or self-host in `public/covers/`.
- `focalX` / `focalY`: percentages from the top-left; Stage 1 zooms around this point, so keep it off the lettering.
- `genre` (Zoom 2, shown with the decade), `year` + `label` (Zoom 3), `hitTrack` (Zoom 4).
- Optional `albumAliases`, `artistAliases`, `difficulty`, `tint` (fallback colour), `date` (pin to a day).

Each day's 5 albums are a seeded draw from the pool (`puzzlesForDate` in `src/lib/game.ts`), with no repeats from the
day before. Every album must also be in **`src/data/catalog.ts`** (the 364-album autocomplete list).

## How it works

| Piece | File |
| --- | --- |
| Daily set, zoom curve, scoring (incl. 75% artist credit), simulated crowd, share text | `src/lib/game.ts` |
| Cover lookup (iTunes) + generated fallback sleeve | `src/lib/artwork.ts`, `src/hooks/useArtwork.ts` |
| Normalisation, typo-tolerant answer check, autocomplete ranking | `src/lib/fuzzy.ts` |
| localStorage (per-day run, rounds, guesses), streaks, 7-day tracker | `src/lib/storage.ts` |
| Run flow (rounds, reveal, summary) and 3-column layout | `src/components/FrameApp.tsx` |
| Square vinyl-sleeve lens (spring zoom around focal point) | `src/components/Lens.tsx` |
| Left panel: run breakdown, streak, optical readout | `src/components/Telemetry.tsx` |
| Right panel: liner-note clues + guess history | `src/components/CluePanel.tsx` |
| Ambient glow (samples the image's colour) | `src/components/AmbientGlow.tsx`, `src/hooks/useDominantColor.ts` |
| Final summary, "How you compare", share | `src/components/Summary.tsx` |

**Typo tolerance:** guesses are compared after stripping accents, punctuation, spaces and a leading "The/A/An".
Up to 1 typo is forgiven on names of 6 characters or fewer, 2 on longer ones (swapped letters count as one typo).
A guess that is itself a different real album or artist from the catalog (e.g. "Revolver" for Abbey Road) is never fuzzy-matched.

**How you compare:** simulated with seeded randomness per date (4,000 virtual players whose skill carries across rounds),
so everyone sees the same numbers. Replace `crowdTotals()` with an API call once you have a backend.

All motion uses one spring (`stiffness: 300, damping: 30`) from `src/lib/motion.ts`, and respects reduced-motion settings.
Album artwork is © the respective artists and labels; check the iTunes Search API terms before a public launch.
