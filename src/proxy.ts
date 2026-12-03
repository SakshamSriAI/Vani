import type { NextRequest } from 'next/server';
import { refreshSupabaseSession } from '@/server/db/supabase-proxy';

/**
 * Next.js 16 Proxy entry point for refreshing Supabase Auth SSR cookies.
 * Actual authorization for protected API routes is enforced in `requireAuth()`.
 */
export async function proxy(request: NextRequest) {
  return refreshSupabaseSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
