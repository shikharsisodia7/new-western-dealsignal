/**
 * Counts events per key in a fixed window. Counts live in this server's memory, so it slows a script
 * down rather than stopping a determined attacker: each server instance keeps its own count.
 */
export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  let counts = new Map<string, number>();
  let windowStart = now();

  return function allow(key: string): boolean {
    if (now() - windowStart >= windowMs) {
      counts = new Map();
      windowStart = now();
    }
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return count <= max;
  };
}
