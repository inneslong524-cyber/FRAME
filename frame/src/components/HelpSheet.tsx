"use client";

import { STAGES } from "@/lib/game";
import { Sheet } from "./Sheet";

export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="How to play">
      <p className="text-[15px] leading-relaxed text-white/70">
        The Daily Album Cover Challenge: 5 iconic album covers a day, each starting as a tight close-up. Name the album in as few zooms
        as you can for up to 1,000 points, or name just the artist for 75%. Up to 5,000 points a day.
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
        A wrong guess or a skip pulls the lens back one step. Small typos are forgiven. Everyone gets the same 5 covers, and a new set drops at midnight UTC.
      </p>
    </Sheet>
  );
}
