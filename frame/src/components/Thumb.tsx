"use client";

/* Small frame thumbnail with the same fallback chain as the lens. */
import { useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { useArtwork } from "@/hooks/useArtwork";

export function Thumb({ puzzle, className }: { puzzle: AlbumPuzzle; className?: string }) {
  const { sources } = useArtwork(puzzle);
  const [i, setI] = useState(0);
  if (!sources.length) return <span className={`shimmer block ${className ?? ""}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={sources[Math.min(i, sources.length - 1)]}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setI((n) => Math.min(n + 1, sources.length - 1))}
      className={`object-cover ${className ?? ""}`}
    />
  );
}
