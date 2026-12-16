"use client";

import { useEffect, useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { tintFor } from "@/lib/artwork";

/**
 * Samples the image's dominant colour on a tiny canvas. Needs the host to send CORS
 * headers (Wikimedia does); if it doesn't, the canvas is tainted and we keep the
 * puzzle's `tint` instead. The visible <img> never uses crossOrigin, so a host
 * without CORS can't break the puzzle image itself.
 */
export function useDominantColor(puzzle: AlbumPuzzle, url?: string): string {
  const [sampled, setSampled] = useState<{ id: string; color: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < data.length; i += 4) {
          const R = data[i], G = data[i + 1], B = data[i + 2];
          const max = Math.max(R, G, B), min = Math.min(R, G, B);
          // weight saturated, mid-bright pixels so the glow isn't always grey
          const weight = 0.15 + (max - min) / 255 + (max > 40 && max < 235 ? 0.3 : 0);
          r += R * weight; g += G * weight; b += B * weight; w += weight;
        }
        if (!cancelled && w) setSampled({ id: puzzle.id, color: `rgb(${Math.round(r / w)}, ${Math.round(g / w)}, ${Math.round(b / w)})` });
      } catch {
        /* tainted canvas: keep the tint */
      }
    };
    if (url && !url.startsWith("data:")) img.src = url;
    return () => {
      cancelled = true;
      img.onload = null;
    };
  }, [puzzle.id, url]);

  return sampled?.id === puzzle.id ? sampled.color : tintFor(puzzle);
}
