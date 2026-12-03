import { NextResponse } from 'next/server';
import { ApiError } from '@/server/security/errors';
import type { ApiErrorResponse } from '@/types/api';

interface RateLimitBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

/**
 * Abstract rate-limiter interface for serverless-ready shared backends
 * (e.g. Redis/Upstash or a dedicated PostgreSQL rate-limit table/RPC).
 */
export interface RateLimiter {
  check: (options: RateLimitOptions) => Promise<RateLimitDecision>;
}

/**
 * Development / unit-test in-memory sliding-window rate limiter.
 * NOT distributed across serverless instances; replace with a shared backend in production.
 */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly store = new Map<string, RateLimitBucket>();

  async check({ key, limit, windowMs }: RateLimitOptions): Promise<RateLimitDecision> {
    const now = Date.now();
    const cutoff = now - windowMs;
    const existing = this.store.get(key) ?? { timestamps: [] };
    const active = existing.timestamps.filter((ts) => ts > cutoff);

    if (active.length >= limit) {
      const oldest = active[0] ?? now;
      const resetAt = oldest + windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }

    active.push(now);
    this.store.set(key, { timestamps: active });
    const oldest = active[0] ?? now;
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - active.length),
      resetAt: oldest + windowMs,
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.store.clear();
  }
}

export const defaultInMemoryRateLimiter = new InMemoryRateLimiter();

/**
 * Builds a standardized 429 JSON error response with a `Retry-After` header.
 */
export function toRateLimitResponse(retryAfterSeconds: number): NextResponse<ApiErrorResponse> {
  const retryAfter = Math.max(1, Math.ceil(retryAfterSeconds));
  return NextResponse.json(
    {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again shortly.',
      },
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfter),
      },
    }
  );
}

/**
 * Lightweight synchronous sliding-window rate limiter per user/action.
 * Note: In-memory per serverless instance; suitable for MVP abuse/burst protection.
 */
export function enforceRateLimit({ key, limit, windowMs }: RateLimitOptions): void {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = buckets.get(key) ?? { timestamps: [] };

  const active = existing.timestamps.filter((ts) => ts > cutoff);
  if (active.length >= limit) {
    throw new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please try again shortly.');
  }

  active.push(now);
  buckets.set(key, { timestamps: active });
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}
