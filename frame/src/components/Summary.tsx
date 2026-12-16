"use client";

import { motion } from "framer-motion";
import { Award, Share2, Timer } from "lucide-react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { badgeForTotal, formatTime, MAX_TOTAL, TIER_NAMES, TOTAL_BUCKETS, toneFor } from "@/lib/game";
import { spring } from "@/lib/motion";
import { totalTime, type RoundRecord } from "@/lib/storage";
import { AnimatedNumber } from "./AnimatedNumber";
import { Countdown } from "./Countdown";
import { TONE_BG } from "./RoundStepper";
import { Thumb } from "./Thumb";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { ...spring, delay },
});

interface Props {
  set: AlbumPuzzle[];
  rounds: RoundRecord[];
  total: number;
  buckets: number[];
  beat: number;
  onShare: () => void;
}

export function Summary({ set, rounds, total, buckets, beat, onShare }: Props) {
  const solved = rounds.filter((r) => r.status === "won").length;
  const badge = badgeForTotal(total, solved);
  const myBucket = TOTAL_BUCKETS.findIndex((b) => total >= b.min);
  const max = Math.max(...buckets);
  const accent = total >= 2500 ? "#10B981" : "#3B82F6";

  return (
    <motion.section {...rise(0.05)} className="glass w-full rounded-[32px] p-5 sm:p-6" aria-label="Today's results">
      <motion.div {...rise(0.1)} className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/45">Total score</p>
        <div className="mt-1 flex items-baseline justify-center gap-2">
          <AnimatedNumber value={total} className="text-[56px] font-semibold leading-none tracking-[-0.05em] tabular-nums" />
          <span className="text-lg text-white/35">/ {MAX_TOTAL.toLocaleString("en-US")}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5" style={{ background: `${accent}1f`, color: accent }}>
            <Award className="size-4" />
            <span className="text-[13px] font-semibold">{badge.title}</span>
            <span className="text-[13px] opacity-70">· {badge.subtitle}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-[13px] text-white/80 ring-1 ring-white/10">
            <Timer className="size-4 text-white/50" />
            <span className="text-white/50">Total time</span>
            <span className="font-semibold tabular-nums">{formatTime(totalTime(rounds))}</span>
          </div>
        </div>
      </motion.div>

      <motion.ul {...rise(0.2)} className="mt-6 space-y-1.5">
        {rounds.map((r, i) => {
          const p = set[i];
          return (
            <motion.li key={p.id} {...rise(0.25 + i * 0.05)} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-2 pr-3">
              <Thumb puzzle={p} className="size-11 shrink-0 rounded-md shadow-[0_0_0_1px_rgba(255,255,255,0.1)]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium">{p.album}</div>
                <div className="truncate text-[12px] text-white/45">
                  {p.artist} · {p.year} · <span className="text-white/30">{TIER_NAMES[p.difficulty - 1]}</span>
                </div>
              </div>
              <span className={`size-2 shrink-0 rounded-full ${TONE_BG[toneFor(r)]}`} />
              <div className="w-16 text-right">
                <div className="text-[14px] font-semibold tabular-nums">{r.score.toLocaleString("en-US")}</div>
                <div className="text-[10px] text-white/40">{r.timedOut ? "Time's up" : r.solvedStage === null ? "Missed" : `Zoom ${r.solvedStage + 1}${r.timeMs !== undefined ? ` · ${formatTime(r.timeMs)}` : ""}`}</div>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>

      <motion.div {...rise(0.45)} className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-xs font-medium uppercase tracking-[0.1em] text-white/45">How you compare</h3>
          <span className="text-[11px] text-white/30">Today&apos;s totals</span>
        </div>
        <ul className="space-y-1.5">
          {buckets.map((pct, i) => {
            const mine = i === myBucket;
            return (
              <li key={TOTAL_BUCKETS[i].label} className="flex items-center gap-3 text-[13px]">
                <span className={`w-16 shrink-0 tabular-nums ${mine ? "font-semibold text-white" : "text-white/50"}`}>{TOTAL_BUCKETS[i].label}</span>
                <div className="relative h-6 flex-1 overflow-hidden rounded-lg bg-white/[0.04]">
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-lg"
                    style={{ background: mine ? accent : "rgba(255,255,255,0.14)", boxShadow: mine ? `0 0 24px -4px ${accent}` : undefined }}
                    initial={{ width: "0%" }}
                    animate={{ width: `${Math.max(4, (pct / max) * 100)}%` }}
                    transition={{ ...spring, delay: 0.55 + i * 0.06 }}
                  />
                  {mine && (
                    <motion.span
                      className="absolute inset-y-0 right-2 flex items-center text-[10px] font-semibold uppercase tracking-wider text-white/80"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.95 }}
                    >
                      You
                    </motion.span>
                  )}
                </div>
                <span className={`w-9 shrink-0 text-right tabular-nums ${mine ? "font-semibold text-white" : "text-white/50"}`}>{pct}%</span>
              </li>
            );
          })}
        </ul>
        <motion.p {...rise(0.9)} className="mt-4 text-center text-[15px] text-white/80">
          You beat <span className="font-semibold" style={{ color: accent }}>{beat}%</span> of players today.
        </motion.p>
      </motion.div>

      <motion.div {...rise(0.6)} className="mt-6 flex items-center gap-2.5">
        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.015 }}
          transition={spring}
          onClick={onShare}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-black"
        >
          <Share2 className="size-4" strokeWidth={2.4} />
          Share result
        </motion.button>
        <div className="flex h-14 flex-col items-center justify-center rounded-full bg-white/[0.06] px-5 ring-1 ring-white/10">
          <span className="text-[10px] uppercase tracking-[0.1em] text-white/40">Next</span>
          <Countdown className="text-[15px] font-semibold" />
        </div>
      </motion.div>

      <p className="mt-4 text-center text-[11px] leading-snug text-white/25">Album artwork © the respective artists and labels.</p>
    </motion.section>
  );
}
