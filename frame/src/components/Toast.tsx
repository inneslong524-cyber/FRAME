"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Sparkles } from "lucide-react";
import { spring } from "@/lib/motion";

export interface ToastMsg {
  id: number;
  text: string;
  kind?: "copied" | "close";
}

export function Toast({ toast }: { toast: ToastMsg | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: -24, scale: 0.9, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -16, scale: 0.95, filter: "blur(4px)" }}
            transition={spring}
            className="glass-strong flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"
          >
            {toast.kind === "close" ? <Sparkles className="size-4 text-amber-300" /> : <CheckCircle2 className="size-4 text-emerald-400" />}
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
