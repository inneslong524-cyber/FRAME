"use client";

import { motion } from "framer-motion";
import { Award, RotateCw, Share2, Users } from "lucide-react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { badgeForTotal, MAX_TOTAL, TIER_NAMES, TOTAL_BUCKETS, toneFor, type Comparison } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { RoundRecord } from "@/lib/storage";
import type { LeaderboardState } from "@/hooks/useLeaderboard";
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
  board: LeaderboardState;
  comparison: Comparison | null;
  onShare: () => void;
}

export function Summary({ set, rounds, total, board, comparison, onShare }: Props) {
  const solved = rounds.filter((r) => r.status === "won").length;
  const badge = badgeForTotal(total, solved);
  const myBucket = TOTAL_BUCKETS.findIndex((b) => total >= b.min);
  const accent = total >= 2500 ? "#10B981" : "#3B82F6";

  return (
    <motion.section {...rise(0.05)} className="glass w-full rounded-[32px] p-5 sm:p-6" aria-label="Today's results">
      <motion.div {...rise(0.1)} className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/45">Total score</p>
        <div className="mt-1 flex items-baseline justify-center gap-2">
          <AnimatedNumber value={total} className="text-[56px] font-semibold leading-none tracking-[-0.05em] tabular-nums" />
          <span className="text-lg text-white/35">/ {MAX_TOTAL.toLocaleString("en-US")}</span>
        </div>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5" style={{ background: `${accent}1f`, color: accent }}>
          <Award className="size-4" />
          <span className="text-[13px] font-semibold">{badge.title}</span>
          <span className="text-[13px] opacity-70">· {badge.subtitle}</span>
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
                <div className="text-[10px] text-white/40">{r.solvedStage === null ? "Missed" : `Zoom ${r.solvedStage + 1}`}</div>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>

      <motion.div {...rise(0.45)} className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-xs font-medium uppercase tracking-[0.1em] text-white/45">How you compare</h3>
          <span className="flex items-center gap-1 text-[11px] tabular-nums text-white/35">
            <Users className="size-3" />
            {comparison ? `${comparison.players.toLocaleString("en-US")} player${comparison.players === 1 ? "" : "s"} today` : "Today's players"}
          </span>
        </div>
        {board.status === "error" ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/[0.04] px-4 py-5 text-center">
            <p className="text-[14px] text-white/70">Couldn&apos;t reach the leaderboard.</p>
            <p className="text-[12px] text-white/35">{board.message}</p>
            <button
              onClick={() => location.reload()}
              className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white/80"
            >
              <RotateCw className="size-3" /> Try again
            </button>
          </div>
        ) : (
          <ComparisonBars comparison={comparison} myBucket={myBucket} accent={accent} />
        )}
        <motion.p {...rise(0.9)} className="mt-4 min-h-[22px] text-center text-[15px] text-white/80">
          {comparison &&
            (comparison.beat === null ? (
              <>You&apos;re the first to finish today. Check back later to see how you stack up.</>
            ) : (
              <>
                You beat <span className="font-semibold" style={{ color: accent }}>{comparison.beat}%</span> of players today
                <span className="text-white/40"> · #{comparison.rank.toLocaleString("en-US")} of {comparison.players.toLocaleString("en-US")}</span>
              </>
            ))}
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

function ComparisonBars({ comparison, myBucket, accent }: { comparison: Comparison | null; myBucket: number; accent: string }) {
  const max = comparison ? Math.max(1, ...comparison.buckets) : 1;
  return (
    <ul className="space-y-1.5" aria-busy={!comparison}>
      {TOTAL_BUCKETS.map((bucket, i) => {
        const pct = comparison?.buckets[i] ?? 0;
        const mine = i === myBucket;
        return (
          <li key={bucket.label} className="flex items-center gap-3 text-[13px]">
            <span className={`w-16 shrink-0 tabular-nums ${mine ? "font-semibold text-white" : "text-white/50"}`}>{bucket.label}</span>
            <div className={`relative h-6 flex-1 overflow-hidden rounded-lg bg-white/[0.04] ${comparison ? "" : "shimmer"}`}>
              {comparison && (
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-lg"
                  style={{ background: mine ? accent : "rgba(255,255,255,0.14)", boxShadow: mine ? `0 0 24px -4px ${accent}` : undefined }}
                  initial={{ width: "0%" }}
                  animate={{ width: `${pct ? Math.max(4, (pct / max) * 100) : 0}%` }}
                  transition={{ ...spring, delay: 0.1 + i * 0.06 }}
                />
              )}
              {mine && comparison && (
                <motion.span
                  className="absolute inset-y-0 right-2 flex items-center text-[10px] font-semibold uppercase tracking-wider text-white/80"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  You
                </motion.span>
              )}
            </div>
            <span className={`w-9 shrink-0 text-right tabular-nums ${mine ? "font-semibold text-white" : "text-white/50"}`}>{comparison ? `${pct}%` : "—"}</span>
          </li>
        );
      })}
    </ul>
  );
}
