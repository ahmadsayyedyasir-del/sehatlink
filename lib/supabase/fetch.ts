// The database is in Ireland and the internet here drops now and then. Without a limit, one
// lost answer leaves a page waiting for minutes. Used by every Supabase client of the app.
const READ_MS = 8_000;
// A write is never sent twice: it may have arrived although its answer was lost.
const WRITE_MS = 15_000;

function attempt(input: RequestInfo | URL, init: RequestInit | undefined, limit: number) {
  const timeout = AbortSignal.timeout(limit);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal }).catch((error: unknown) => {
    // The database library retries a TimeoutError three more times, which would turn 16 seconds
    // into more than a minute. It never retries an AbortError.
    if (timeout.aborted) throw new DOMException("No answer within the time limit", "AbortError");
    throw error;
  });
}

/** fetch with a time limit. A read that gets no answer is tried once more. */
export function createLimitedFetch({ readMs = READ_MS, writeMs = WRITE_MS } = {}): typeof fetch {
  return async (input, init) => {
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method !== "GET" && method !== "HEAD") return attempt(input, init, writeMs);
    try {
      return await attempt(input, init, readMs);
    } catch (error) {
      if (init?.signal?.aborted) throw error;
      return attempt(input, init, readMs);
    }
  };
}

export const limitedFetch = createLimitedFetch();
