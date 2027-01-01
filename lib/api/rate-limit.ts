// A sliding window kept in memory: it is lost on a restart and counts one server only.

export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  let nextSweep = 0;

  /** Counts this request. False when the caller has used up the window. */
  return function allow(key: string, now = Date.now()): boolean {
    const recent = (times: number[]) => times.filter((time) => now - time < windowMs);
    // Forget callers that have gone quiet, so the map cannot grow without end.
    if (now >= nextSweep) {
      for (const [other, times] of hits) if (recent(times).length === 0) hits.delete(other);
      nextSweep = now + windowMs;
    }
    const times = recent(hits.get(key) ?? []);
    const allowed = times.length < limit;
    if (allowed) times.push(now);
    hits.set(key, times);
    return allowed;
  };
}
