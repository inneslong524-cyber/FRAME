"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Disc3, Lock, Mic2, Music2, Tag, Timer, X, ZoomOut } from "lucide-react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { decadeOf, ROUND_SECONDS } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { GuessEntry } from "@/lib/storage";

export function cluesFor(p: AlbumPuzzle) {
  return [
    { at: 1, icon: Tag, label: "Genre & decade", text: `${decadeOf(p.year)} ${p.genre}` },
    { at: 2, icon: Disc3, label: "Release year & label", text: `${p.year} · ${p.label}` },
    { at: 3, icon: Music2, label: "Hit single", text: p.hitTrack },
  ];
}

export function CluePanel({ puzzle, stage, guesses }: { puzzle: AlbumPuzzle; stage: number; guesses: GuessEntry[] }) {
  return (
    <div className="flex flex-col gap-4">
      <section className="glass rounded-[28px] p-5">
        <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Liner notes</h3>
        <div className="space-y-2">
          {cluesFor(puzzle).map(({ at, icon: Icon, label, text }) => {
            const open = stage >= at;
            return (
              <motion.div
                key={`${puzzle.id}-${at}`}
                layout
                transition={spring}
                className={`relative overflow-hidden rounded-2xl p-3.5 ring-1 ${open ? "bg-white/[0.07] ring-white/15" : "bg-white/[0.02] ring-white/[0.06]"}`}
              >
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em]">
                  {open ? <Icon className="size-3.5 text-[#3B82F6]" /> : <Lock className="size-3.5 text-white/25" />}
                  <span className={open ? "text-white/55" : "text-white/25"}>{label}</span>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  {open ? (
                    <motion.p
                      key="open"
                      initial={{ opacity: 0, y: 6, filter: "blur(6px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={spring}
                      className="mt-1.5 text-[14px] leading-snug text-white"
                    >
                      {text}
                    </motion.p>
                  ) : (
                    <motion.p key="locked" exit={{ opacity: 0 }} className="mt-1.5 text-[13px] text-white/25">
                      Unlocks at Zoom {at + 1}
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
        <p className="mt-3 flex items-start gap-2 text-[12px] leading-snug text-white/40">
          <Disc3 className="mt-px size-3.5 shrink-0" />
          Name the album title. Artist names don&apos;t count. You have {ROUND_SECONDS} seconds.
        </p>
      </section>

      <GuessHistory guesses={guesses} />
    </div>
  );
}

const PILL = {
  hit: { cls: "bg-emerald-500/15 text-emerald-300", icon: Check, label: "Correct" },
  artist: { cls: "bg-sky-400/15 text-sky-300", icon: Mic2, label: "Artist" },
  wrong: { cls: "bg-rose-500/15 text-rose-300", icon: X, label: "Wrong" },
  skip: { cls: "bg-white/10 text-white/50", icon: ZoomOut, label: "Skipped" },
  timeout: { cls: "bg-rose-500/15 text-rose-300", icon: Timer, label: "Time's up" },
} as const;

export function GuessHistory({ guesses }: { guesses: GuessEntry[] }) {
  return (
    <section className="glass rounded-[28px] p-5">
      <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Guess history</h3>
      {guesses.length === 0 ? (
        <p className="py-3 text-center text-[13px] text-white/30">No guesses yet this round.</p>
      ) : (
        <ul className="space-y-1.5">
          <AnimatePresence initial={false}>
            {guesses.map((g, i) => {
              const pill = PILL[g.result];
              const Icon = pill.icon;
              return (
                <motion.li
                  key={`${i}-${g.text}`}
                  layout
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={spring}
                  className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2"
                >
                  <span className="w-4 text-[11px] tabular-nums text-white/30">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[13px] ${g.result === "skip" || g.result === "timeout" ? "italic text-white/40" : "text-white/85"}`}>
                      {g.result === "skip" ? "Zoomed out" : g.result === "timeout" ? "Clock ran out" : g.text}
                    </span>
                    {g.matched && <span className="block truncate text-[11px] text-emerald-300/70">Spelling corrected → {g.matched}</span>}
                  </span>
                  <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${pill.cls}`}>
                    <Icon className="size-3" strokeWidth={2.6} />
                    {pill.label}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
