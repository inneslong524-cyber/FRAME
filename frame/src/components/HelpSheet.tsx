"use client";

import { STAGES } from "@/lib/game";
import { Sheet } from "./Sheet";

export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="How to play">
      <p className="text-[15px] leading-relaxed text-white/70">
        Every day brings 5 mystery frames: iconic album covers and film stills. Each starts as an extreme close-up. Name it in as few
        zooms as you can. Up to 1,000 points a round, 5,000 a day.
      </p>
      <ul className="mt-4 space-y-2">
        {STAGES.map((s, i) => (
          <li key={s.points} className="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 text-sm ring-1 ring-white/10">
            <span className="text-white/80">
              Zoom {i + 1} <span className="text-white/40">· {s.scale}×</span>
              <span className="ml-2 text-white/40">{["", "+ category", "+ year", "+ trivia", "+ initials"][i]}</span>
            </span>
            <span className="font-semibold tabular-nums">{s.points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] leading-relaxed text-white/45">
        A wrong guess or a skip pulls the lens back one step. Small typos are forgiven. Everyone gets the same 5 frames, and a new set arrives at midnight UTC.
      </p>
    </Sheet>
  );
}
