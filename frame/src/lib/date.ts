const DAY_MS = 86_400_000;

/** UTC calendar day as YYYY-MM-DD. */
export function utcDateKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function parseDateKey(key: string): number {
  return Date.parse(`${key}T00:00:00Z`);
}

export function addDays(key: string, delta: number): string {
  return utcDateKey(new Date(parseDateKey(key) + delta * DAY_MS));
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDateKey(b) - parseDateKey(a)) / DAY_MS);
}

export function msUntilNextUtcMidnight(now: number = Date.now()): number {
  const next = Math.floor(now / DAY_MS) * DAY_MS + DAY_MS;
  return next - now;
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
