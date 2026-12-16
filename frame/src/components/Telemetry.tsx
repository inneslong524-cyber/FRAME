"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import { Disc3, Flame, Mic2, Trophy } from "lucide-react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { formatTime, MAX_TOTAL, ROUNDS, STAGES, TIER_NAMES, toneFor } from "@/lib/game";
import { spring } from "@/lib/motion";
import { totalTime, type RoundRecord } from "@/lib/storage";
import { AnimatedNumber } from "./AnimatedNumber";

const TONE_TEXT = { great: "text-emerald-400", ok: "text-amber-300", artist: "text-sky-300", miss: "text-rose-400" } as const;

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-[28px] p-5">
      <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">{title}</h3>
      {children}
    </section>
  );
}

/** Optical readout: current magnification on a 6× → 1× rail. */
export function LensReadout({ scale }: { scale: number }) {
  const min = 1;
  const max = STAGES[0].scale;
  const pos = (s: number) => ((max - s) / (max - min)) * 100; // 0% at 6×, 100% at 1×
  const visible = Math.round((1 / (scale * scale)) * 100);
  return (
    <Panel title="Optical readout">
      <div className="flex items-end justify-between">
        <div className="text-[44px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
          <AnimatedDecimal value={scale} />
          <span className="text-2xl text-white/40">×</span>
        </div>
        <div className="pb-1 text-right text-[11px] leading-tight text-white/45">
          <div className="tabular-nums text-white/80">{visible}%</div>
          of frame visible
        </div>
      </div>
      <div className="relative mt-4 h-8">
        <div className="absolute inset-x-0 top-3 h-[2px] rounded-full bg-white/10" />
        {[...STAGES.map((s) => s.scale), 1].map((s) => (
          <div key={s} className="absolute top-1.5 -translate-x-1/2" style={{ left: `${pos(s)}%` }}>
            <div className={`mx-auto h-3.5 w-px ${s >= scale ? "bg-white/50" : "bg-white/15"}`} />
            <div className="mt-1 text-[9px] tabular-nums text-white/35">{s === 1.08 ? "" : `${s}×`}</div>
          </div>
        ))}
        <motion.div
          className="absolute top-[7px] size-3.5 -translate-x-1/2 rounded-full bg-[#3B82F6] shadow-[0_0_14px_#3B82F6] ring-2 ring-[#0A0A0B]"
          initial={false}
          animate={{ left: `${pos(scale)}%` }}
          transition={spring}
        />
      </div>
    </Panel>
  );
}

function AnimatedDecimal({ value }: { value: number }) {
  // Animate hundredths as an integer, then format as x.xx (e.g. 4.20, 1.35).
  const mv = useSpring(value * 100, { stiffness: 300, damping: 30 });
  const text = useTransform(mv, (v) => (Math.round(v) / 100).toFixed(2));
  useEffect(() => {
    mv.set(value * 100);
  }, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

export function Telemetry({
  set,
  rounds,
  active,
  total,
  streak,
  best,
  scale,
  done,
}: {
  set: AlbumPuzzle[];
  rounds: RoundRecord[];
  active: number;
  total: number;
  streak: number;
  best: number;
  scale: number;
  done: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Today's run">
        <div className="mb-4 flex items-baseline gap-1.5">
          <AnimatedNumber roll value={total} className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums" />
          <span className="text-sm text-white/40">/ {MAX_TOTAL.toLocaleString("en-US")}</span>
          {totalTime(rounds) > 0 && <span className="ml-auto text-[12px] tabular-nums text-white/45">⏱ {formatTime(totalTime(rounds))}</span>}
        </div>
        <ul className="space-y-1">
          {Array.from({ length: ROUNDS }, (_, i) => {
            const r = rounds[i];
            const p = set[i];
            const finished = r && r.status !== "playing";
            const live = !done && i === active && !finished;
            const Icon = finished && r.matchedBy === "artist" ? Mic2 : Disc3;
            return (
              <motion.li
                key={i}
                layout
                transition={spring}
                className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 ${live ? "bg-white/[0.07] ring-1 ring-[#3B82F6]/50" : ""}`}
              >
                <span className="w-5 text-[12px] tabular-nums text-white/40">{i + 1}</span>
                <Icon className={`size-3.5 ${finished || live ? "text-white/60" : "text-white/20"}`} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-white/70">
                  {finished ? p.album : live ? `Zoom ${r.marks.length + 1}` : <span className="text-white/30">{TIER_NAMES[p.difficulty - 1]}</span>}
                </span>
                <span
                  className={`text-[13px] font-semibold tabular-nums ${finished ? TONE_TEXT[toneFor(r)] : live ? "text-white" : "text-white/20"}`}
                >
                  {finished ? r.score.toLocaleString("en-US") : live ? <AnimatedNumber value={STAGES[r.marks.length].points} /> : "0"}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </Panel>

      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-[24px] p-4">
          <Flame className="mb-2 size-4 text-orange-400" />
          <div className="text-2xl font-semibold tabular-nums tracking-tight">{streak}</div>
          <div className="text-[11px] text-white/45">Day streak</div>
        </div>
        <div className="glass rounded-[24px] p-4">
          <Trophy className="mb-2 size-4 text-amber-300" />
          <div className="text-2xl font-semibold tabular-nums tracking-tight">{best.toLocaleString("en-US")}</div>
          <div className="text-[11px] text-white/45">Best run</div>
        </div>
      </div>

      <LensReadout scale={scale} />
    </div>
  );
}
