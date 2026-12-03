import crypto from 'node:crypto';
import type { User } from '@supabase/supabase-js';
import { getCronSecret } from '@/server/config/env';
import { createSupabaseServerClient } from '@/server/db/supabase-server';
import { ApiError } from '@/server/security/errors';

export interface AuthContext {
  user: User;
  userId: string;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

/**
 * Verifies the authenticated Supabase user from request cookies/JWT.
 * Throws ApiError(401) if unauthenticated.
 */
export async function requireAuth(): Promise<AuthContext> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  return {
    user,
    userId: user.id,
    supabase,
  };
}

/**
 * Verifies the Authorization: Bearer <CRON_SECRET> header using constant-time comparison.
 */
export function requireCronAuth(request: Request): void {
  const expected = getCronSecret();
  const authHeader = request.headers.get('authorization') ?? '';
  const prefix = 'Bearer ';

  if (!authHeader.startsWith(prefix)) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing cron authorization.');
  }

  const provided = authHeader.slice(prefix.length);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid cron authorization.');
  }
}
