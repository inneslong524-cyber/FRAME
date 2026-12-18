"use client";

import { useEffect, useState } from "react";

/** Date.now(), refreshed every `ms` while `running`; null when stopped. Client-only components. */
export function useTicker(running: boolean, ms = 100): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, ms);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
      setNow(null);
    };
  }, [running, ms]);
  return running ? now : null;
}
