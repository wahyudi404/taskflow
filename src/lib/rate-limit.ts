/**
 * Small in-memory sliding-window rate limiter.
 *
 * State lives in this process only: on a multi-instance deployment each
 * instance counts separately, so the effective limit is per instance.
 * That is a deliberate trade-off for a self-hosted MVP — no extra
 * infrastructure — and is documented in the README.
 */
export type RateLimitResult = {
  allowed: boolean;
  /** Seconds until the oldest hit leaves the window (0 when allowed). */
  retryAfterSeconds: number;
  /** Hits still available in the current window after this check. */
  remaining: number;
};

export type RateLimiter = {
  /** Would one more hit for `key` be allowed right now? Does not record. */
  check: (key: string, now?: number) => RateLimitResult;
  /** Record a hit for `key` and report whether it was within the limit. */
  hit: (key: string, now?: number) => RateLimitResult;
  /** Forget all hits for `key` (e.g. after a successful login). */
  reset: (key: string) => void;
};

export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
}): RateLimiter {
  const { limit, windowMs } = options;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Rate limit must be a positive integer.");
  }
  if (!(windowMs > 0)) {
    throw new Error("Rate limit window must be positive.");
  }

  const hits = new Map<string, number[]>();

  function prune(key: string, now: number): number[] {
    const cutoff = now - windowMs;
    const kept = (hits.get(key) ?? []).filter((at) => at > cutoff);
    if (kept.length === 0) {
      hits.delete(key);
    } else {
      hits.set(key, kept);
    }
    return kept;
  }

  function result(kept: number[], now: number): RateLimitResult {
    if (kept.length >= limit) {
      const oldest = kept[0];
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((oldest + windowMs - now) / 1000),
        ),
        remaining: 0,
      };
    }
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: limit - kept.length,
    };
  }

  return {
    check(key, now = Date.now()) {
      return result(prune(key, now), now);
    },
    hit(key, now = Date.now()) {
      const kept = prune(key, now);
      const verdict = result(kept, now);
      if (!verdict.allowed) {
        return verdict;
      }
      kept.push(now);
      hits.set(key, kept);
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: limit - kept.length,
      };
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

/** Human-friendly wait text for auth error messages. */
export function formatRetryAfter(retryAfterSeconds: number): string {
  if (retryAfterSeconds < 60) {
    return `${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}`;
  }
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}
