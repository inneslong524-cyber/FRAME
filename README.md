# FRAME — Daily Album Cover Challenge

Five album covers a day, getting harder each round (mainstream classic → cult classic). Each starts as a 4.2×
close-up; every wrong guess or skip pulls the lens back (4.2× → 2.8× → 1.9× → 1.35× → 1.08× → full sleeve).
Name the album title (artist names don't count) for up to 1,000 points a round, 5,000 a day. Each round has a
30-second clock; total time is the tie-breaker on the results and share card.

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
- `difficulty` 1–5 decides the round: 1 mainstream classic, 2 well-known hit, 3 fan favourite, 4 deep cut,
  5 niche / cult classic. Keep at least 2 albums per tier.
- Optional `albumAliases` (alternative spellings, also offered in autocomplete), `tint` (fallback colour), `date` (pin to a day).

Each day takes one album per tier, Round 1 = tier 1 … Round 5 = tier 5 (`puzzlesForDate` in `src/lib/game.ts`).
Each tier cycles through its albums in a seeded order, so nothing repeats until the tier has been used up. Every album
must also be in **`src/data/catalog.ts`** (the 367-album autocomplete list, which searches album titles only).

## How it works

| Piece | File |
| --- | --- |
| Daily set (difficulty tiers), zoom curve, scoring, round clock, simulated crowd, share text | `src/lib/game.ts` |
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
"&" and "and" are treated alike. Up to 1 typo is forgiven on titles of 4–6 characters, 2 on longer ones (a wrong,
missing, extra or swapped letter each count as one), and a "Spelling corrected → …" toast confirms it. Titles of
3 characters or fewer ("21", "AM") and number titles ("1989") must be exact. A guess that is itself a different real
album or an artist name (e.g. "Revolver" for Abbey Road, or "Nirvana" for Nevermind) never counts.

**Round clock:** 30 seconds per round, shown as a ring around the aperture (amber under 10s, pulsing red under 5s, with
a tick each of the last 5 seconds). It starts when you tap Start in Round 1, and about 0.7s after each later cover
loads; it is stopped during reveals. It runs on the wall clock, so reloading the page doesn't reset it. At 0:00 the
round ends with 0 points and the cover is revealed.

**How you compare:** simulated with seeded randomness per date (4,000 virtual players whose skill carries across rounds),
so everyone sees the same numbers. Replace `crowdTotals()` with an API call once you have a backend.

All motion uses one spring (`stiffness: 300, damping: 30`) from `src/lib/motion.ts`, and respects reduced-motion settings.
Album artwork is © the respective artists and labels; check the iTunes Search API terms before a public launch.
