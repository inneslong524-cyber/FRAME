"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";
import { mulberry32 } from "@/lib/rng";

const SHAPES = ["circle", "square", "triangle", "spark"] as const;

/** A tasteful burst of small geometric particles radiating from the sleeve edges. */
export function Confetti({ seed, colors, count = 30 }: { seed: number; colors: string[]; count?: number }) {
  const parts = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + rng() * 0.4;
      const dist = 52 + rng() * 26; // % of frame size, from the centre outward past the edge
      return {
        shape: SHAPES[Math.floor(rng() * SHAPES.length)],
        color: colors[i % colors.length],
        x0: Math.cos(angle) * 38,
        y0: Math.sin(angle) * 38,
        x1: Math.cos(angle) * dist,
        y1: Math.sin(angle) * dist + 6,
        size: 5 + rng() * 6,
        rot: (rng() - 0.5) * 540,
        delay: rng() * 0.08,
      };
    });
  }, [seed, colors, count]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
      {parts.map((p, i) => (
        <motion.span
          key={i}
          className="absolute"
          style={{ width: p.size, height: p.size, marginLeft: -p.size / 2, marginTop: -p.size / 2 }}
          initial={{ left: `${50 + p.x0}%`, top: `${50 + p.y0}%`, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{
            left: `${50 + p.x1}%`,
            top: `${50 + p.y1}%`,
            opacity: [0, 1, 1, 0],
            scale: [0.4, 1, 1, 0.6],
            rotate: p.rot,
          }}
          transition={{ duration: 1.1, delay: p.delay, ease: [0.16, 1, 0.3, 1], opacity: { duration: 1.1, times: [0, 0.1, 0.65, 1], delay: p.delay } }}
        >
          <Shape kind={p.shape} color={p.color} />
        </motion.span>
      ))}
    </div>
  );
}

function Shape({ kind, color }: { kind: (typeof SHAPES)[number]; color: string }) {
  if (kind === "circle") return <span className="block size-full rounded-full" style={{ background: color }} />;
  if (kind === "square") return <span className="block size-full rounded-[2px]" style={{ background: color }} />;
  if (kind === "triangle")
    return (
      <svg viewBox="0 0 10 10" className="block size-full">
        <path d="M5 0 L10 9 L0 9 Z" fill={color} />
      </svg>
    );
  return (
    <svg viewBox="0 0 10 10" className="block size-full">
      <path d="M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z" fill={color} />
    </svg>
  );
}
