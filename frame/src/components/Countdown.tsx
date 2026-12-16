"use client";

import { formatCountdown, msUntilNextUtcMidnight } from "@/lib/date";
import { useNow } from "@/hooks/useClock";

export function Countdown({ className }: { className?: string }) {
  const now = useNow();
  return (
    <span className={`tabular-nums ${className ?? ""}`} suppressHydrationWarning>
      {now === null ? "--:--:--" : formatCountdown(msUntilNextUtcMidnight(now))}
    </span>
  );
}
