"use client";

import { motion, useAnimate, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import type { ArtworkState } from "@/hooks/useArtwork";
import { lensSpring, spring } from "@/lib/motion";

interface Props {
  puzzle: AlbumPuzzle;
  art: ArtworkState;
  scale: number;
  revealed: boolean;
}

/** Square 1:1 album sleeve with edge lighting; the record slides out on reveal. */
export function Lens({ puzzle, art, scale, revealed }: Props) {
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [scope, animate] = useAnimate();

  const src = art.sources.find((s) => !failed.has(s));
  const loaded = !!src && loadedSrc === src;

  // Each pull-back gets a short focus-hunt blur, like a real lens racking focus.
  useEffect(() => {
    if (!scope.current) return;
    animate(scope.current, { filter: ["blur(6px)", "blur(0px)"] }, { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
  }, [scale, animate, scope]);

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: "var(--lens-h)" }}>
      {/* the record, tucked behind the sleeve until the reveal */}
      <motion.div
        aria-hidden
        className="vinyl absolute inset-[3%] rounded-full"
        initial={false}
        animate={{ x: revealed ? "16%" : "0%", rotate: revealed ? 40 : 0, opacity: revealed ? 1 : 0 }}
        transition={{ ...spring, opacity: { duration: 0.2 } }}
      />

      <div
        className="sleeve relative aspect-square w-full overflow-hidden rounded-[14px] bg-[#141416]"
        onContextMenu={(e) => e.preventDefault()}
      >
        {src && (
          <motion.img
            ref={scope}
            key={src}
            src={src}
            alt={revealed ? `${puzzle.album} by ${puzzle.artist}` : "Today's mystery album cover"}
            draggable={false}
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedSrc(src)}
            onError={() => setFailed((f) => new Set(f).add(src))}
            className="absolute inset-0 size-full select-none object-cover"
            style={{ transformOrigin: `${puzzle.focalX}% ${puzzle.focalY}%` }}
            initial={{ scale, opacity: 0 }}
            animate={{ scale, opacity: loaded ? 1 : 0 }}
            transition={{ scale: lensSpring, opacity: { duration: 0.4 } }}
          />
        )}

        <AnimatePresence>
          {!loaded && <motion.div className="shimmer absolute inset-0" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring} />}
        </AnimatePresence>

        {/* sleeve edge lighting + subtle print texture */}
        <div aria-hidden className="sleeve-light pointer-events-none absolute inset-0" />

        {/* viewfinder chrome while playing */}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" initial={false} animate={{ opacity: revealed ? 0 : 1 }} transition={spring}>
          <div className="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.5)]" />
          {["left-4 top-4 border-l border-t", "right-4 top-4 border-r border-t", "left-4 bottom-4 border-l border-b", "right-4 bottom-4 border-r border-b"].map((c) => (
            <span key={c} className={`absolute size-5 rounded-[3px] border-white/50 ${c}`} />
          ))}
          <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
        </motion.div>
      </div>
    </div>
  );
}
