"use client";

import { useSyncExternalStore } from "react";
import { utcDateKey } from "@/lib/date";

type Listener = () => void;
const listeners = new Set<Listener>();
let timer: ReturnType<typeof setInterval> | null = null;
let now = 0;

function subscribe(l: Listener) {
  listeners.add(l);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getNow = () => (now ? Math.floor(now / 1000) * 1000 : Math.floor(Date.now() / 1000) * 1000);

/** Ticking clock (ms, whole seconds). `null` during SSR/hydration so markup always matches. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getNow, () => null);
}

/** Today's UTC date key; `null` on the server and during hydration. */
export function useToday(): string | null {
  const t = useNow();
  return t === null ? null : utcDateKey(new Date(t));
}
