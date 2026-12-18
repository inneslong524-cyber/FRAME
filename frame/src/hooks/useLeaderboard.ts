"use client";

import { useEffect, useState } from "react";
import type { DayResults } from "@/lib/game";
import { playerId } from "@/lib/storage";

export type LeaderboardState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; results: DayResults };

/**
 * Real "How you compare" data. When the run is finished, posts this player's result once
 * (the server dedupes by anonymous player ID), then reads the day's distribution. Refreshes
 * when the tab regains focus so late players show up.
 */
export function useLeaderboard(opts: {
  date: string;
  enabled: boolean;
  stages: (number | null)[];
  submitted: boolean;
  onSubmitted: () => void;
}): LeaderboardState {
  const { date, enabled, stages, submitted, onSubmitted } = opts;
  const [state, setState] = useState<LeaderboardState>({ status: "loading" });
  const stagesKey = stages.join(",");

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const read = async (res: Response) => {
      const json = (await res.json().catch(() => ({}))) as DayResults & { error?: string };
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
      return json;
    };
    const load = async (post: boolean) => {
      try {
        const results = post
          ? await read(
              await fetch("/api/results", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date, playerId: playerId(), stages: stagesKey.split(",").map((s) => (s === "" ? null : Number(s))) }),
              }),
            )
          : await read(await fetch(`/api/results?date=${date}`, { cache: "no-store" }));
        if (!alive) return;
        if (post) onSubmitted();
        setState({ status: "ready", results });
      } catch (err) {
        if (alive) setState({ status: "error", message: err instanceof Error ? err.message : "Network error" });
      }
    };
    load(!submitted);
    const onFocus = () => document.visibilityState === "visible" && load(false);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onFocus);
    };
    // onSubmitted is a fresh closure each render; the effect only needs to rerun when these change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, date, stagesKey, submitted]);

  return state;
}
