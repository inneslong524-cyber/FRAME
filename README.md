# FRAME — the daily zoom-out game

Five iconic album covers and film frames a day. Each starts as a 6× macro crop; every wrong guess or skip pulls the lens back.
Up to 1,000 points a round, 5,000 a day.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (also type-checks)
```

## Swapping in your own puzzles

Everything lives in **`src/data/puzzles.ts`** (comments explain each field):

- `image` / `fallbacks`: image URLs. For production, drop files in `public/puzzles/` and use `"/puzzles/name.jpg"`.
  If every URL fails, the game shows a generated placeholder instead of breaking.
- `focalX` / `focalY`: percentages from the top-left. The lens zooms around this point, so Zoom 1 lands exactly on it.
- `category` (Zoom 2 clue), `year` (Zoom 3), `trivia` (Zoom 4), creator initials (Zoom 5, derived from `creator`).
- `tint`: fallback colour for the ambient glow when the image host doesn't allow colour sampling.
- `date`: optional `YYYY-MM-DD` to force a puzzle into that day's set.

Each day's 5 puzzles are a seeded draw from the pool (`puzzlesForDate` in `src/lib/game.ts`): at least one album and one film,
and no repeats from the day before when the pool is big enough. Every answer must also appear in **`src/data/catalog.ts`**
(the 200-title autocomplete list); in dev a console warning tells you if one is missing.

## How it works

| Piece | File |
| --- | --- |
| Daily set, scoring, simulated crowd, share text | `src/lib/game.ts` |
| Normalisation, typo-tolerant answer check, autocomplete ranking | `src/lib/fuzzy.ts` |
| localStorage (per-day run, rounds, guesses), streaks, 7-day tracker | `src/lib/storage.ts` |
| Run flow (rounds, reveal, summary) and 3-column layout | `src/components/FrameApp.tsx` |
| Lens (spring zoom around focal point, image fallbacks) | `src/components/Lens.tsx` |
| Left panel: run breakdown, streak, optical readout | `src/components/Telemetry.tsx` |
| Right panel: progressive clues + guess history | `src/components/CluePanel.tsx` |
| Ambient glow (samples the image's colour) | `src/components/AmbientGlow.tsx`, `src/hooks/useDominantColor.ts` |
| Final summary, "How you compare", share | `src/components/Summary.tsx` |

**Typo tolerance:** guesses are compared after stripping accents, punctuation, spaces and a leading "The/A/An".
Up to 1 typo is forgiven on titles of 6 characters or fewer, 2 on longer ones (swapped letters count as one typo).
A guess that is itself a different real title from the catalog (e.g. "The Godfather Part II") is never fuzzy-matched.

**How you compare:** simulated with seeded randomness per date (4,000 virtual players whose skill carries across rounds),
so everyone sees the same numbers. Replace `crowdTotals()` with an API call once you have a backend.

All motion uses one spring (`stiffness: 300, damping: 30`) from `src/lib/motion.ts`, and respects reduced-motion settings.
Placeholder images are public-domain works from Wikimedia Commons.
