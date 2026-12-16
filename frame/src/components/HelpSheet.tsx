"use client";

import { STAGES } from "@/lib/game";
import { Sheet } from "./Sheet";

export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="How to play">
      <p className="text-[15px] leading-relaxed text-white/70">
        The Daily Album Cover Challenge: 5 album covers a day, from a mainstream classic in Round 1 to a cult favourite in Round 5. Each
        starts as a tight close-up. Name the album title in as few zooms as you can for up to 1,000 points (artist names don&apos;t
        count). Up to 5,000 points a day.
      </p>
      <ul className="mt-4 space-y-2">
        {STAGES.map((s, i) => (
          <li key={s.points} className="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 text-sm ring-1 ring-white/10">
            <span className="text-white/80">
              Zoom {i + 1} <span className="text-white/40">· {s.scale}×</span>
              <span className="ml-2 text-white/40">{["", "+ genre & decade", "+ year & label", "+ hit single", ""][i]}</span>
            </span>
            <span className="font-semibold tabular-nums">{s.points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] leading-relaxed text-white/45">
        You have 30 seconds per cover; when the clock hits zero the round ends with 0 points. A wrong guess or a skip pulls the lens
        back one step. Small typos are forgiven. Your total time is the tie-breaker. Everyone gets the same 5 covers, and a new set
        drops at midnight UTC.
      </p>
    </Sheet>
  );
}
