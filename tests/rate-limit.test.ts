import { describe, expect, it } from "vitest";
import { createRateLimiter, formatRetryAfter } from "@/lib/rate-limit";

const MINUTE = 60_000;

describe("createRateLimiter", () => {
  it("allows hits up to the limit, then blocks", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 15 * MINUTE });
    const t0 = 1_000_000;
    expect(limiter.hit("a", t0)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 2,
    });
    expect(limiter.hit("a", t0 + 1000).allowed).toBe(true);
    expect(limiter.hit("a", t0 + 2000).allowed).toBe(true);
    const blocked = limiter.hit("a", t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    // Oldest hit leaves the window 15 minutes after t0.
    expect(blocked.retryAfterSeconds).toBe(15 * 60 - 3);
  });

  it("check does not record a hit", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: MINUTE });
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.hit("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 0).allowed).toBe(false);
  });

  it("recovers as the sliding window moves past old hits", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10 * MINUTE });
    limiter.hit("a", 0);
    limiter.hit("a", 5 * MINUTE);
    expect(limiter.check("a", 9 * MINUTE).allowed).toBe(false);
    // First hit expires at 10 minutes; one slot frees up.
    expect(limiter.check("a", 10 * MINUTE + 1).allowed).toBe(true);
    expect(limiter.hit("a", 10 * MINUTE + 1).allowed).toBe(true);
    expect(limiter.check("a", 10 * MINUTE + 2).allowed).toBe(false);
    // Everything expires eventually.
    expect(limiter.check("a", 21 * MINUTE).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: MINUTE });
    expect(limiter.hit("ip|a@example.com", 0).allowed).toBe(true);
    expect(limiter.hit("ip|a@example.com", 0).allowed).toBe(false);
    expect(limiter.hit("ip|b@example.com", 0).allowed).toBe(true);
    expect(limiter.hit("other-ip|a@example.com", 0).allowed).toBe(true);
  });

  it("reset clears a key (successful login)", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: MINUTE });
    limiter.hit("a", 0);
    limiter.hit("a", 0);
    expect(limiter.check("a", 0).allowed).toBe(false);
    limiter.reset("a");
    expect(limiter.check("a", 0).allowed).toBe(true);
  });

  it("rejects invalid configuration", () => {
    expect(() => createRateLimiter({ limit: 0, windowMs: MINUTE })).toThrow();
    expect(() => createRateLimiter({ limit: 1.5, windowMs: MINUTE })).toThrow();
    expect(() => createRateLimiter({ limit: 1, windowMs: 0 })).toThrow();
  });
});

describe("formatRetryAfter", () => {
  it("formats seconds and minutes", () => {
    expect(formatRetryAfter(1)).toBe("1 second");
    expect(formatRetryAfter(45)).toBe("45 seconds");
    expect(formatRetryAfter(60)).toBe("1 minute");
    expect(formatRetryAfter(61)).toBe("2 minutes");
    expect(formatRetryAfter(900)).toBe("15 minutes");
  });
});
