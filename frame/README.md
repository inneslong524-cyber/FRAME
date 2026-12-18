# Groovle — Daily Album Cover Challenge

Five album covers a day, getting harder each round (mainstream classic → cult classic). Each starts as a 4.2×
close-up; every wrong guess or skip pulls the lens back (4.2× → 2.8× → 1.9× → 1.35× → 1.08× → full sleeve).
Name the album title (artist names don't count) for up to 1,000 points a round, 5,000 a day.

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
**An album is never shown twice:** each tier is a queue in file order, and each day takes the next unused album of
every tier. Always add new albums at the **end** of `puzzles.ts` so days already scheduled don't change. With the
current 192 albums the schedule runs until **2027-01-20** (the tier-1 queue runs out first); `npm run dev` logs the
date. If the albums run out, the game shows "New covers are on the way" instead of repeating one.

Puzzle albums are added to autocomplete automatically; `src/data/catalog.ts` holds extra titles (so players can
make wrong guesses that look real). Autocomplete searches album titles only.

## How it works

| Piece | File |
| --- | --- |
| Daily set (difficulty tiers), zoom curve, scoring, leaderboard maths, share text | `src/lib/game.ts` |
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

**How you compare (real leaderboard):** when a player finishes, the game posts which zoom each round was solved on
to `POST /api/results` (`src/app/api/results/route.ts`). The server works out the total itself, counts each anonymous
browser ID once per day, and `GET /api/results?date=…` returns the day's score distribution. The results screen shows
the real buckets, your percentile and your position, and refreshes when you come back to the tab.

Storage (`src/lib/server/results-store.ts`):
- **Local / your own server:** nothing to set up. Results go to `.data/results.json` (git-ignored).
- **Vercel or any serverless host:** add Upstash Redis (Vercel dashboard → Storage → Upstash), which sets
  `KV_REST_API_URL` / `KV_REST_API_TOKEN`; `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` also work.
  Without it the API returns 503 and the results screen says the leaderboard is unavailable, rather than faking data.

All motion uses one spring (`stiffness: 300, damping: 30`) from `src/lib/motion.ts`, and respects reduced-motion settings.
Album artwork is © the respective artists and labels; check the iTunes Search API terms before a public launch.
