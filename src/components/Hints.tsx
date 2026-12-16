"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { AlbumPuzzle } from "@/data/puzzles";
import { spring } from "@/lib/motion";
import { cluesFor } from "./CluePanel";

/** Compact clue chips for the single-column (mobile) layout. */
export function Hints({ puzzle, stage }: { puzzle: AlbumPuzzle; stage: number }) {
  const hints = cluesFor(puzzle).filter((h) => stage >= h.at);
  return (
    <div className="flex min-h-[34px] flex-wrap justify-center gap-2">
      <AnimatePresence initial={false}>
        {hints.length === 0 && (
          <motion.p
            key="empty"
            className="py-2 text-center text-[13px] text-white/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            Name the album (or just the artist). Clues unlock as the lens pulls back.
          </motion.p>
        )}
        {hints.map(({ at, icon: Icon, text }) => (
          <motion.div
            key={`${puzzle.id}-${at}`}
            layout
            initial={{ opacity: 0, y: 10, scale: 0.92, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={spring}
            className={`glass flex max-w-full items-center gap-1.5 px-3 py-1.5 text-[13px] text-white/85 ${at === 3 ? "rounded-2xl" : "rounded-full"}`}
          >
            <Icon className="size-3.5 shrink-0 text-[#3B82F6]" />
            <span className={at === 3 ? "text-left leading-snug" : "truncate"}>{text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
