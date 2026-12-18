"use client";

import { motion } from "framer-motion";
import { Check, Minus } from "lucide-react";
import type { Stats } from "@/lib/storage";
import { spring } from "@/lib/motion";
import { Countdown } from "./Countdown";
import { Sheet } from "./Sheet";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export function StatsSheet({ open, onClose, stats }: { open: boolean; onClose: () => void; stats: Stats }) {
  const tiles = [
    { label: "Current streak", value: stats.currentStreak },
    { label: "Max streak", value: stats.maxStreak },
    { label: "Days played", value: stats.played },
    { label: "Covers named %", value: stats.winPct },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Your stats">
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map((t, i) => (
          <motion.div
            key={t.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: 0.04 * i }}
            className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10"
          >
            <div className="text-3xl font-semibold tabular-nums tracking-tight">{t.value}</div>
            <div className="mt-0.5 text-xs text-white/50">{t.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-2.5 flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
        <span className="text-xs text-white/50">Best daily run</span>
        <span className="font-semibold tabular-nums">{stats.best.toLocaleString("en-US")} / 5,000</span>
      </div>

      <h3 className="mb-3 mt-6 text-xs font-medium uppercase tracking-[0.1em] text-white/45">Last 7 days</h3>
      <div className="flex justify-between gap-1.5">
        {stats.last7.map((d, i) => {
          const dow = DOW[new Date(`${d.date}T00:00:00Z`).getUTCDay()];
          const style =
            d.status === "done"
              ? "bg-emerald-500 text-white"
              : d.status === "today"
                ? "ring-1 ring-[#3B82F6] text-[#3B82F6]"
                : "bg-white/[0.06] text-white/30";
          const Icon = d.status === "done" ? Check : Minus;
          return (
            <motion.div
              key={d.date}
              className="flex flex-1 flex-col items-center gap-1.5"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...spring, delay: 0.15 + i * 0.04 }}
            >
              <div className={`grid aspect-square w-full max-w-11 place-items-center rounded-full ${style}`} title={`${d.date}: ${d.status}`}>
                {d.status === "today" ? <span className="size-1.5 rounded-full bg-[#3B82F6]" /> : <Icon className="size-4" strokeWidth={2.6} />}
              </div>
              <span className="text-[11px] text-white/40">{dow}</span>
              <span className="h-3 text-[9px] tabular-nums text-white/35">{d.total !== undefined ? `${(d.total / 1000).toFixed(1)}k` : ""}</span>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
        <div>
          <div className="text-xs text-white/50">Next Groovle in</div>
          <div className="text-[11px] text-white/30">Resets at midnight UTC</div>
        </div>
        <Countdown className="text-2xl font-semibold tracking-tight" />
      </div>
    </Sheet>
  );
}
