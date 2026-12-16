"use client";

import { motion } from "framer-motion";
import { formatTime, ROUND_MS, STAGES } from "@/lib/game";
import { spring } from "@/lib/motion";
import type { Mark } from "@/lib/game";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  stage: number; // 0-4, or 5 when revealed
  marks: Mark[];
  finished: boolean;
  score: number;
  clock: { remaining: number; running: boolean; timeMs?: number; timedOut?: boolean };
}

const clockColor = (ms: number) => (ms <= 5000 ? "#F43F5E" : ms <= 10000 ? "#F59E0B" : "#3B82F6");

/** The 30-second countdown drawn as a ring around the aperture: blue → amber (<10s) → pulsing red (<5s). */
function ClockRing({ remaining, running }: { remaining: number; running: boolean }) {
  const r = 21;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, remaining / ROUND_MS));
  const color = clockColor(remaining);
  return (
    <svg viewBox="0 0 46 46" className="pointer-events-none absolute -inset-[5px] size-[46px] -rotate-90" aria-hidden>
      <circle cx="23" cy="23" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
      <motion.circle
        cx="23"
        cy="23"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={false}
        animate={{ strokeDashoffset: c * (1 - frac), stroke: color, opacity: running && remaining <= 5000 ? [1, 0.45, 1] : 1 }}
        transition={{ strokeDashoffset: { duration: 0.12, ease: "linear" }, stroke: { duration: 0.3 }, opacity: { duration: 0.8, repeat: Infinity } }}
        style={{ filter: remaining <= 10000 ? `drop-shadow(0 0 4px ${color})` : undefined }}
      />
    </svg>
  );
}

function ClockReadout({ clock, finished }: { clock: Props["clock"]; finished: boolean }) {
  if (finished) {
    return (
      <span className={`tabular-nums normal-case tracking-tight ${clock.timedOut ? "text-rose-400" : "text-white/70"}`}>
        {clock.timedOut ? "Time's up" : clock.timeMs !== undefined ? formatTime(clock.timeMs) : ""}
      </span>
    );
  }
  const secs = Math.ceil(clock.remaining / 1000);
  const urgent = clock.running && clock.remaining <= 5000;
  return (
    <motion.span
      role="timer"
      aria-label={`${secs} seconds left`}
      className="rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums tracking-tight"
      style={{ color: clockColor(clock.remaining), background: `${clockColor(clock.remaining)}1f` }}
      animate={urgent ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={urgent ? { duration: 1, repeat: Infinity } : spring}
    >
      0:{String(secs).padStart(2, "0")}
    </motion.span>
  );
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

export function ApertureMeter({ stage, marks, finished, score, clock }: Props) {
  const active = Math.min(stage, STAGES.length - 1);
  const atStake = finished ? score : STAGES[active].points;
  return (
    <div className="glass flex items-center gap-3 rounded-full py-2 pl-2 pr-4">
      <div className="relative ml-[3px]">
        <ApertureIcon stage={finished ? 5 : stage} />
        {!finished && <ClockRing remaining={clock.remaining} running={clock.running} />}
      </div>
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
          <ClockReadout clock={clock} finished={finished} />
          <span className="normal-case tracking-tight text-white">
            <AnimatedNumber value={atStake} className="tabular-nums text-sm font-semibold" />
            <span className="ml-0.5 text-white/45">pts</span>
          </span>
        </div>
      </div>
    </div>
  );
}
