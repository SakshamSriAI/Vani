import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/db/supabase-server';

const DEFAULT_SUCCESS_REDIRECT = '/dashboard';
const ERROR_REDIRECT = '/login';

export interface AuthCallbackClient {
  auth: {
    exchangeCodeForSession: (code: string) => Promise<{ error: { message: string } | null }>;
  };
}

/**
 * Validates that a redirect target is a safe internal relative path.
 * Blocks protocol-relative URLs (`//evil.com`), backslashes, and full URLs.
 */
export function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return DEFAULT_SUCCESS_REDIRECT;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return DEFAULT_SUCCESS_REDIRECT;
  }
  return trimmed;
}

/**
 * Exchanges a Supabase Auth PKCE/OAuth authorization code for a cookie-backed session.
 */
export async function handleAuthCallback(
  request: Request,
  createClient: () => Promise<AuthCallbackClient> = createSupabaseServerClient
): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get('code')?.trim();
  const providerError = url.searchParams.get('error');
  const nextPath = sanitizeRedirectPath(url.searchParams.get('next'));

  if (providerError) {
    const errorUrl = new URL(ERROR_REDIRECT, url.origin);
    errorUrl.searchParams.set('error', 'auth_callback_failed');
    return NextResponse.redirect(errorUrl);
  }

  if (!code) {
    const errorUrl = new URL(ERROR_REDIRECT, url.origin);
    errorUrl.searchParams.set('error', 'missing_code');
    return NextResponse.redirect(errorUrl);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const errorUrl = new URL(ERROR_REDIRECT, url.origin);
      errorUrl.searchParams.set('error', 'auth_callback_failed');
      return NextResponse.redirect(errorUrl);
    }

    return NextResponse.redirect(new URL(nextPath, url.origin));
  } catch {
    const errorUrl = new URL(ERROR_REDIRECT, url.origin);
    errorUrl.searchParams.set('error', 'auth_callback_failed');
    return NextResponse.redirect(errorUrl);
  }
}
