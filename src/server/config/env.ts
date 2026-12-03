import { z } from 'zod';

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required'),
});

const adminEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
});

const cronEnvSchema = z.object({
  CRON_SECRET: z.string().min(16, 'CRON_SECRET must be at least 16 characters'),
});

function assertServerContext(): void {
  if (typeof window !== 'undefined') {
    throw new Error('Server environment configuration cannot be accessed in the browser.');
  }
}

export function getSupabasePublicEnv() {
  assertServerContext();
  return publicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function getSupabaseAdminEnv() {
  assertServerContext();
  const pub = getSupabasePublicEnv();
  const admin = adminEnvSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  return { ...pub, ...admin };
}

export function getCronSecret(): string {
  assertServerContext();
  return cronEnvSchema.parse({
    CRON_SECRET: process.env.CRON_SECRET,
  }).CRON_SECRET;
}
