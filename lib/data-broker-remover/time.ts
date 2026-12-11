/** Whole days between a Unix timestamp (seconds) and now. */
export function daysSinceUnix(unixSeconds: number, nowMs: number = Date.now()): number {
  return Math.floor((nowMs / 1000 - unixSeconds) / 86400);
}
