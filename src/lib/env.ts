/**
 * Typed public environment configuration for the Vani frontend.
 * Only NEXT_PUBLIC_* variables are exposed to the browser.
 * Never place secret keys or server-only credentials here.
 */
export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  wsBaseUrl: process.env.NEXT_PUBLIC_WS_BASE_URL ?? "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
} as const;
