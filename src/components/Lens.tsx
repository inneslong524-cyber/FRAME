"use client";

import { motion, useAnimate, AnimatePresence, type Transition } from "framer-motion";
import { useEffect, useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import type { ArtworkState } from "@/hooks/useArtwork";
import { tintFor } from "@/lib/artwork";
import { lensSpring, spring } from "@/lib/motion";
import { Confetti } from "./Confetti";

/** The win "snap": a touch looser than the house spring so it lands with a little bounce. */
const snapSpring: Transition = { type: "spring", stiffness: 260, damping: 22 };

export interface Celebration {
  key: number; // changes per win so one-shot effects replay
  stage: number; // 0-4
  points: number;
}

interface Props {
  puzzle: AlbumPuzzle;
  art: ArtworkState;
  scale: number;
  revealed: boolean;
  won: boolean;
  celebration: Celebration | null;
}

/** Square 1:1 album sleeve with edge lighting; on a win the record slides out and spins. */
export function Lens({ puzzle, art, scale, revealed, won, celebration }: Props) {
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [scope, animate] = useAnimate();

  const src = art.sources.find((s) => !failed.has(s));
  const loaded = !!src && loadedSrc === src;
  const recordOut = revealed && won;
  const gold = celebration?.stage === 0;
  const pulse = gold ? "#F5C451" : "#10B981";

  // Each pull-back gets a short focus-hunt blur, like a real lens racking focus (skipped on the win snap).
  useEffect(() => {
    if (!scope.current || recordOut) return;
    animate(scope.current, { filter: ["blur(6px)", "blur(0px)"] }, { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
  }, [scale, animate, scope, recordOut]);

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: "var(--lens-h)" }}>
      <motion.div
        className="relative"
        initial={false}
        animate={recordOut ? { x: "-10%", scale: 0.8 } : { x: "0%", scale: 1 }}
        transition={snapSpring}
      >
        {/* the record: tucked behind the sleeve, slides halfway out on a win */}
        <motion.div
          aria-hidden
          className="vinyl absolute inset-[3%] rounded-full"
          initial={false}
          animate={{ x: recordOut ? "44%" : "0%", opacity: recordOut ? 1 : 0 }}
          transition={{ ...snapSpring, delay: recordOut && celebration ? 0.12 : 0, opacity: { duration: 0.15 } }}
        >
          <motion.div
            className="absolute inset-0 rounded-full"
            animate={recordOut ? { rotate: 360 } : { rotate: 0 }}
            transition={recordOut ? { duration: 1.8, ease: "linear", repeat: Infinity } : { duration: 0 }}
          >
            <div className="vinyl-sheen absolute inset-0 rounded-full" />
            {/* centre label */}
            <div
              className="absolute left-1/2 top-1/2 grid size-[34%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              style={{ background: `radial-gradient(circle, #0A0A0B 0 6%, ${tintFor(puzzle)} 7% 100%)` }}
            >
              <span className="absolute top-[18%] text-[clamp(6px,1.4vw,9px)] font-bold tracking-[0.12em] text-black/60">GROOVLE</span>
              <span className="absolute bottom-[20%] h-px w-[40%] bg-black/30" />
            </div>
          </motion.div>
        </motion.div>

        <div className="sleeve relative aspect-square w-full overflow-hidden rounded-[14px] bg-[#141416]" onContextMenu={(e) => e.preventDefault()}>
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
              animate={{ scale, opacity: loaded ? 1 : 0, filter: "blur(0px)" }}
              transition={{ scale: recordOut ? snapSpring : lensSpring, opacity: { duration: 0.4 } }}
            />
          )}

          <AnimatePresence>
            {!loaded && <motion.div className="shimmer absolute inset-0" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring} />}
          </AnimatePresence>

          <div aria-hidden className="sleeve-light pointer-events-none absolute inset-0" />

          {/* viewfinder chrome while playing */}
          <motion.div aria-hidden className="pointer-events-none absolute inset-0" initial={false} animate={{ opacity: revealed ? 0 : 1 }} transition={spring}>
            <div className="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.5)]" />
            {["left-4 top-4 border-l border-t", "right-4 top-4 border-r border-t", "left-4 bottom-4 border-l border-b", "right-4 bottom-4 border-r border-b"].map((c) => (
              <span key={c} className={`absolute size-5 rounded-[3px] border-white/50 ${c}`} />
            ))}
            <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
          </motion.div>

          {/* win flash across the artwork */}
          {celebration && (
            <motion.div
              key={`flash-${celebration.key}`}
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(circle at ${puzzle.focalX}% ${puzzle.focalY}%, ${pulse}55, transparent 65%)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.7, times: [0, 0.15, 1] }}
            />
          )}
        </div>

        {/* emerald / gold border pulse around the sleeve */}
        {celebration && (
          <motion.div
            key={`pulse-${celebration.key}`}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10 rounded-[14px]"
            initial={{ opacity: 0, scale: 1 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [1, 1.025, 1.05],
              boxShadow: [`0 0 0 0px ${pulse}00`, `0 0 0 3px ${pulse}, 0 0 48px 6px ${pulse}88`, `0 0 0 1px ${pulse}00, 0 0 80px 10px ${pulse}00`],
            }}
            transition={{ duration: 1, times: [0, 0.18, 1], ease: "easeOut" }}
          />
        )}
      </motion.div>

      {/* floating score pop-up */}
      {celebration && (
        <motion.div
          key={`pop-${celebration.key}`}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[38%] z-30 -translate-x-1/2"
          initial={{ opacity: 0, y: 20, scale: 0.6 }}
          animate={{ opacity: [0, 1, 1, 0], y: [20, -10, -50, -80], scale: [0.6, 1.08, 1, 0.96] }}
          transition={{ duration: 1.7, times: [0, 0.2, 0.7, 1], ease: [0.16, 1, 0.3, 1] }}
        >
          <span
            className="block rounded-full px-4 py-1.5 text-[22px] font-semibold tabular-nums tracking-tight text-black shadow-[0_10px_40px_-8px_rgba(0,0,0,0.6)]"
            style={{ background: gold ? "linear-gradient(135deg,#FFE7A3,#F5C451 55%,#D79B2B)" : "linear-gradient(135deg,#7CF3C3,#10B981)" }}
          >
            +{celebration.points.toLocaleString("en-US")}
          </span>
        </motion.div>
      )}

      {celebration && celebration.stage <= 1 && (
        <Confetti
          key={`confetti-${celebration.key}`}
          seed={celebration.key}
          colors={gold ? ["#F5C451", "#FFE7A3", "#FFFFFF", tintFor(puzzle)] : ["#10B981", "#7CF3C3", "#FFFFFF", tintFor(puzzle)]}
        />
      )}
    </div>
  );
}
