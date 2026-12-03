import { ApiError } from '@/server/security/errors';

interface RateLimitBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

/**
 * Lightweight sliding-window rate limiter per user/action.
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
