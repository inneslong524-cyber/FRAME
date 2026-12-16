"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Mic2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { formatTime, rankFor } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { RoundRecord } from "@/lib/storage";

const AUTO_MS = 4500;

const RANK_STYLE = {
  gold: "bg-[#F5C451]/12 ring-[#F5C451]/40",
  emerald: "bg-emerald-500/12 text-emerald-300 ring-emerald-400/40",
  blue: "bg-[#3B82F6]/15 text-[#8AB4FF] ring-[#3B82F6]/45",
  silver: "bg-white/10 text-white/80 ring-white/25",
} as const;

/** Caption + "Next Round →" after a round ends. Auto-advances after a few seconds unless the player taps the card. */
export function RoundReveal({
  puzzle,
  round,
  link,
  isLast,
  onNext,
}: {
  puzzle: AlbumPuzzle;
  round: RoundRecord;
  link?: string;
  isLast: boolean;
  onNext: () => void;
}) {
  const won = round.status === "won";
  const artistOnly = won && round.matchedBy === "artist";
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const t = setTimeout(onNext, AUTO_MS);
    return () => clearTimeout(t);
  }, [held, onNext]);

  const time = round.timeMs !== undefined ? ` · ${formatTime(round.timeMs)}` : "";
  const status = round.timedOut
    ? "Time's up"
    : !won
      ? `Missed${time}`
      : `${artistOnly ? "Artist named" : "Solved"} on Zoom ${(round.solvedStage ?? 0) + 1}${time}`;
  const Icon = !won ? X : artistOnly ? Mic2 : Check;
  const tone = !won ? "bg-rose-500/15 text-rose-400" : artistOnly ? "bg-sky-400/15 text-sky-300" : "bg-emerald-500/15 text-emerald-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
      transition={spring}
      className="glass flex flex-col gap-4 rounded-[28px] p-5"
      // tapping the card (not a button or link) pauses auto-advance so the player can linger
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest("button,a")) setHeld(true);
      }}
    >
      <div className="flex items-start gap-3">
        <div className={`grid size-10 shrink-0 place-items-center rounded-2xl ${tone}`}>
          <Icon className="size-5" strokeWidth={2.6} />
        </div>
        <div className="min-w-0 flex-1">
          {won && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.15 }}
              className={`mb-2 inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-bold tracking-[0.14em] ring-1 ${RANK_STYLE[rankFor(round.solvedStage ?? 4).tone]}`}
            >
              <span className={rankFor(round.solvedStage ?? 4).tone === "gold" ? "shimmer-gold" : undefined}>{rankFor(round.solvedStage ?? 4).title}</span>
            </motion.div>
          )}
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">{status}</p>
          <h2 className="mt-0.5 text-balance text-xl font-semibold leading-tight tracking-tight">{puzzle.album}</h2>
          <p className="text-[14px] text-white/55">
            {puzzle.artist} · {puzzle.year}
          </p>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setHeld(true)}
              className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-white/50 transition-colors hover:text-white"
            >
              Listen on Apple Music <ArrowUpRight className="size-3" />
            </a>
          )}
        </div>
        <div className="text-right">
          <div className={`text-2xl font-semibold tabular-nums tracking-tight ${won ? "text-white" : "text-white/40"}`}>+{round.score.toLocaleString("en-US")}</div>
          <div className="text-[11px] text-white/40">{artistOnly ? "75% · artist" : "pts"}</div>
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
