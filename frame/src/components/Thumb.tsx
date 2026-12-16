"use client";

/* Small frame thumbnail with the same fallback chain as the lens. */
import { useMemo, useState } from "react";
import type { Puzzle } from "@/data/puzzles";
import { sourcesFor } from "@/lib/images";

export function Thumb({ puzzle, className }: { puzzle: Puzzle; className?: string }) {
  const sources = useMemo(() => sourcesFor(puzzle), [puzzle]);
  const [i, setI] = useState(0);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={sources[i]}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setI((n) => Math.min(n + 1, sources.length - 1))}
      className={`object-cover ${className ?? ""}`}
    />
  );
}
