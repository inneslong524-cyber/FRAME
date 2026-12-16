"use client";

import { motion, useAnimate, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import type { Puzzle } from "@/data/puzzles";
import { sourcesFor } from "@/lib/images";
import { lensSpring, spring } from "@/lib/motion";

interface Props {
  puzzle: Puzzle;
  scale: number;
  revealed: boolean;
}

export function Lens({ puzzle, scale, revealed }: Props) {
  const sources = useMemo(() => sourcesFor(puzzle), [puzzle]);
  const [srcIndex, setSrcIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [aspect, setAspect] = useState(1);
  const [scope, animate] = useAnimate();

  // Each pull-back gets a short focus-hunt blur, like a real lens racking focus.
  useEffect(() => {
    if (!scope.current) return;
    animate(scope.current, { filter: ["blur(7px)", "blur(0px)"] }, { duration: 0.55, ease: [0.22, 1, 0.36, 1] });
  }, [scale, animate, scope]);

  return (
    <motion.div
      layout
      transition={spring}
      className="relative mx-auto overflow-hidden rounded-[28px] bg-white/[0.03] ring-1 ring-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"
      style={{ aspectRatio: aspect, width: `min(100%, calc(var(--lens-h) * ${aspect}))` }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <motion.img
        ref={scope}
        key={sources[srcIndex]}
        src={sources[srcIndex]}
        alt={revealed ? `${puzzle.answer} — ${puzzle.creator}` : "Today's mystery frame"}
        draggable={false}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          if (w && h) setAspect(Math.min(1.85, Math.max(0.62, w / h)));
          setLoaded(true);
        }}
        onError={() => setSrcIndex((i) => Math.min(i + 1, sources.length - 1))}
        className="absolute inset-0 size-full select-none object-cover"
        style={{ transformOrigin: `${puzzle.focalX}% ${puzzle.focalY}%` }}
        initial={{ scale, opacity: 0 }}
        animate={{ scale, opacity: loaded ? 1 : 0 }}
        transition={{ scale: lensSpring, opacity: { duration: 0.4 } }}
      />

      {/* loading shimmer */}
      <AnimatePresence>
        {!loaded && (
          <motion.div
            className="absolute inset-0 shimmer"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={spring}
          />
        )}
      </AnimatePresence>

      {/* viewfinder chrome */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        initial={false}
        animate={{ opacity: revealed ? 0 : 1 }}
        transition={spring}
      >
        <div className="absolute inset-0 shadow-[inset_0_0_120px_rgba(0,0,0,0.55)]" />
        {["left-4 top-4 border-l border-t", "right-4 top-4 border-r border-t", "left-4 bottom-4 border-l border-b", "right-4 bottom-4 border-r border-b"].map((c) => (
          <span key={c} className={`absolute size-5 rounded-[3px] border-white/50 ${c}`} />
        ))}
        <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
      </motion.div>
    </motion.div>
  );
}
