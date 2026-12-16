"use client";

import { motion } from "framer-motion";
import { ROUNDS, toneFor } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { RoundRecord } from "@/lib/storage";
import { AnimatedNumber } from "./AnimatedNumber";

export const TONE_BG = { great: "bg-emerald-500", ok: "bg-amber-400", artist: "bg-sky-400", miss: "bg-rose-500" } as const;

export function RoundStepper({ rounds, active, done, total }: { rounds: RoundRecord[]; active: number; done: boolean; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="shrink-0 text-[13px] font-medium tabular-nums text-white/60">
        {done ? (
          "Run complete"
        ) : (
          <>
            Round <span className="text-white">{active + 1}</span> of {ROUNDS}
          </>
        )}
      </span>
      <div className="flex flex-1 gap-1.5" role="list" aria-label="Round progress">
        {Array.from({ length: ROUNDS }, (_, i) => {
          const r = rounds[i];
          const finished = r && r.status !== "playing";
          const isActive = !done && i === active && !finished;
          return (
            <div key={i} role="listitem" className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              {finished && (
                <motion.div
                  className={`absolute inset-0 origin-left rounded-full ${TONE_BG[toneFor(r)]}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={spring}
                />
              )}
              {isActive && (
                <motion.div
                  layoutId="round-pill"
                  className="absolute inset-0 rounded-full bg-[#3B82F6]"
                  animate={{ opacity: [0.65, 1, 0.65] }}
                  transition={{ layout: spring, opacity: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } }}
                  style={{ boxShadow: "0 0 12px #3B82F6" }}
                />
              )}
            </div>
          );
        })}
      </div>
      <span className="shrink-0 text-[13px] tabular-nums text-white/45 lg:hidden">
        <AnimatedNumber roll value={total} className="font-semibold text-white" />
      </span>
    </div>
  );
}
