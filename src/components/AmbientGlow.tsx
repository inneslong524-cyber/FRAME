"use client";

import { motion } from "framer-motion";

/** Soft, slow-breathing light behind the frame. Colour follows the image, size follows the zoom. */
export function AmbientGlow({ color, stage }: { color: string; stage: number }) {
  const t = Math.min(stage, 5) / 5; // 0 at macro → 1 at full frame
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute left-1/2 top-[38%] aspect-square w-[110vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        initial={false}
        animate={{ backgroundColor: color, opacity: 0.16 + t * 0.14, scale: 0.75 + t * 0.4 }}
        transition={{ type: "spring", stiffness: 300, damping: 30, backgroundColor: { duration: 1.4 } }}
        style={{ filter: "blur(120px)" }}
      />
      <motion.div
        className="absolute left-1/2 top-[38%] aspect-square w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        initial={false}
        animate={{ backgroundColor: color, opacity: [0.1, 0.18, 0.1] }}
        transition={{ opacity: { duration: 6, repeat: Infinity, ease: "easeInOut" }, backgroundColor: { duration: 1.4 } }}
        style={{ filter: "blur(80px)", mixBlendMode: "screen" }}
      />
    </div>
  );
}
