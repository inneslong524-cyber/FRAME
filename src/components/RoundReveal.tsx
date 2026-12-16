"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Puzzle } from "@/data/puzzles";
import { spring } from "@/lib/motion";
import type { RoundRecord } from "@/lib/storage";

const AUTO_MS = 4500;

/** Caption + "Next Round →" after a round ends. Auto-advances after a few seconds unless the player taps the card. */
export function RoundReveal({ puzzle, round, isLast, onNext }: { puzzle: Puzzle; round: RoundRecord; isLast: boolean; onNext: () => void }) {
  const won = round.status === "won";
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const t = setTimeout(onNext, AUTO_MS);
    return () => clearTimeout(t);
  }, [held, onNext]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
      transition={spring}
      className="glass flex flex-col gap-4 rounded-[28px] p-5"
      // tapping the card (not the button) pauses auto-advance so the player can linger
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest("button")) setHeld(true);
      }}
    >
      <div className="flex items-start gap-3">
        <div className={`grid size-10 shrink-0 place-items-center rounded-2xl ${won ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
          {won ? <Check className="size-5" strokeWidth={2.6} /> : <X className="size-5" strokeWidth={2.6} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">
            {won ? `Solved on Zoom ${(round.solvedStage ?? 0) + 1}` : "Missed"} · {puzzle.kind === "album" ? "Album" : "Film"}
          </p>
          <h2 className="mt-0.5 text-balance text-xl font-semibold leading-tight tracking-tight">{puzzle.answer}</h2>
          <p className="text-[14px] text-white/55">
            {puzzle.creator} · {puzzle.year}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-semibold tabular-nums tracking-tight ${won ? "text-white" : "text-white/40"}`}>+{round.score}</div>
          <div className="text-[11px] text-white/40">pts</div>
        </div>
      </div>
      <motion.button
        whileTap={{ scale: 0.96 }}
        whileHover={{ scale: 1.01 }}
        transition={spring}
        onClick={onNext}
        autoFocus
        className="relative flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-white text-[15px] font-semibold text-black"
      >
        {!held && (
          <motion.span
            aria-hidden
            className="absolute inset-y-0 left-0 bg-black/[0.08]"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: AUTO_MS / 1000, ease: "linear" }}
          />
        )}
        <span className="relative">{isLast ? "See your results" : "Next Round"}</span>
        <ArrowRight className="relative size-4" strokeWidth={2.4} />
      </motion.button>
    </motion.div>
  );
}
