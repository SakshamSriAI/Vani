import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdminEnv } from '@/server/config/env';

/**
 * Creates a service-role Supabase client that bypasses RLS.
 * MUST ONLY be used in internal, CRON_SECRET-authenticated background workers
 * or tightly scoped server-only operations where user cookies are unavailable.
 */
export function createSupabaseAdminClient() {
  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = getSupabaseAdminEnv();

  return createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
