"use client";

import { motion } from "framer-motion";
import { STAGES } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { Mark } from "@/lib/game";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  stage: number; // 0-4, or 5 when revealed
  marks: Mark[];
  finished: boolean;
  score: number;
}

/** Aperture blades close down as the lens pulls back. */
function ApertureIcon({ stage }: { stage: number }) {
  const open = 1 - Math.min(stage, 5) / 6; // 1 = wide open
  const blades = 6;
  return (
    <svg viewBox="0 0 40 40" className="size-9" aria-hidden>
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      <motion.g animate={{ rotate: stage * 18 }} transition={spring} style={{ originX: "20px", originY: "20px" }}>
        {Array.from({ length: blades }, (_, i) => (
          <motion.path
            key={i}
            d="M20 20 L20 3.5 A16.5 16.5 0 0 1 34.3 11.75 Z"
            fill="rgba(255,255,255,0.10)"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="0.6"
            transform={`rotate(${(360 / blades) * i} 20 20)`}
          />
        ))}
      </motion.g>
      <motion.circle
        cx="20"
        cy="20"
        fill="#0A0A0B"
        stroke="#3B82F6"
        strokeWidth="1.2"
        initial={false}
        animate={{ r: 3 + open * 9 }}
        transition={spring}
      />
    </svg>
  );
}

export function ApertureMeter({ stage, marks, finished, score }: Props) {
  const active = Math.min(stage, STAGES.length - 1);
  const atStake = finished ? score : STAGES[active].points;
  return (
    <div className="glass flex items-center gap-3 rounded-full py-2 pl-2 pr-4">
      <ApertureIcon stage={finished ? 5 : stage} />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex gap-1" role="list" aria-label="Focus level">
          {STAGES.map((s, i) => {
            const m = marks[i];
            const isActive = !finished && i === active;
            const color =
              m === "hit" ? "bg-emerald-500" : m === "wrong" ? "bg-rose-500/80" : m === "skip" ? "bg-white/30" : "bg-white/10";
            return (
              <div key={s.points} role="listitem" className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className={`absolute inset-0 rounded-full ${color}`}
                  initial={false}
                  animate={{ opacity: m ? 1 : 0 }}
                  transition={spring}
                />
                {isActive && (
                  <motion.div layoutId="focus-pill" className="absolute inset-0 rounded-full bg-[#3B82F6]" transition={spring} />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-[0.08em] text-white/45">
          <span>{finished ? "Final" : `Zoom ${active + 1} · ${STAGES[active].scale}×`}</span>
          <span className="normal-case tracking-tight text-white">
            <AnimatedNumber value={atStake} className="tabular-nums text-sm font-semibold" />
            <span className="ml-0.5 text-white/45">pts</span>
          </span>
        </div>
      </div>
    </div>
  );
}
