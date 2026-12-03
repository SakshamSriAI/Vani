import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/server/db/supabase-server';
import { getProfile, type ProfileQueryClient } from '@/server/modules/profile/profile.service';
import { requireAuth } from '@/server/security/auth';
import { ApiError, toErrorResponse } from '@/server/security/errors';
import { enforceRateLimit } from '@/server/security/rate-limit';
import type {
  ApiSuccessResponse,
  AuthSessionResponse,
  CurrentUserResponse,
  LogoutResponse,
} from '@/types/api';

export const registerSchema = z
  .object({
    email: z.string().trim().email('Please provide a valid email address.').max(254),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be at most 128 characters.'),
    displayName: z.string().trim().min(1).max(80).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('Please provide a valid email address.').max(254),
    password: z.string().min(1, 'Password is required.').max(128),
  })
  .strict();

export interface AuthSupabaseUser {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  identities?: Array<unknown> | null;
}

export interface AuthOperationClient {
  auth: {
    signUp: (params: {
      email: string;
      password: string;
      options?: { data?: { display_name?: string } };
    }) => Promise<{
      data: { user: AuthSupabaseUser | null; session: unknown | null };
      error: { message: string; status?: number; code?: string } | null;
    }>;
    signInWithPassword: (params: {
      email: string;
      password: string;
    }) => Promise<{
      data: { user: AuthSupabaseUser | null; session: unknown | null };
      error: { message: string; status?: number; code?: string } | null;
    }>;
    signOut: () => Promise<{
      error: { message: string } | null;
    }>;
  };
}

export interface MeAuthContext {
  user: AuthSupabaseUser;
  userId: string;
  supabase: ProfileQueryClient;
}

function getClientIdentifier(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid JSON request body.');
  }
}

function toSafeUserSummary(user: AuthSupabaseUser) {
  return {
    id: user.id,
    email: user.email ?? null,
    emailConfirmedAt: user.email_confirmed_at ?? null,
  };
}

export async function handleRegister(
  request: Request,
  createClient: () => Promise<AuthOperationClient> = createSupabaseServerClient as unknown as () => Promise<AuthOperationClient>
): Promise<NextResponse> {
  try {
    enforceRateLimit({
      key: `auth:register:${getClientIdentifier(request)}`,
      limit: 5,
      windowMs: 60_000,
    });

    const rawBody = await parseJsonBody(request);
    const parsed = registerSchema.parse(rawBody);
    const normalizedEmail = parsed.email.toLowerCase();

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: parsed.password,
      options: parsed.displayName
        ? { data: { display_name: parsed.displayName } }
        : undefined,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already registered') || msg.includes('already exists') || error.code === 'user_already_exists') {
        throw new ApiError(409, 'CONFLICT', 'An account with this email already exists.');
      }
      if (error.status === 429) {
        throw new ApiError(429, 'RATE_LIMITED', 'Too many registration attempts. Please try again shortly.');
      }
      if (error.status === 400 || error.status === 422) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'Unable to register with the provided details.');
      }
      throw new ApiError(500, 'INTERNAL_ERROR', 'Registration failed. Please try again.');
    }

    // Supabase returns empty identities when email already exists and enumeration protection is on
    if (!data.user || (Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
      throw new ApiError(409, 'CONFLICT', 'An account with this email already exists.');
    }

    const body: ApiSuccessResponse<AuthSessionResponse> = {
      data: {
        user: toSafeUserSummary(data.user),
        requiresEmailConfirmation: !data.session,
      },
    };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleLogin(
  request: Request,
  createClient: () => Promise<AuthOperationClient> = createSupabaseServerClient as unknown as () => Promise<AuthOperationClient>
): Promise<NextResponse> {
  try {
    enforceRateLimit({
      key: `auth:login:${getClientIdentifier(request)}`,
      limit: 10,
      windowMs: 60_000,
    });

    const rawBody = await parseJsonBody(request);
    const parsed = loginSchema.parse(rawBody);

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.email.toLowerCase(),
      password: parsed.password,
    });

    if (error || !data.user || !data.session) {
      if (error?.status === 429) {
        throw new ApiError(429, 'RATE_LIMITED', 'Too many login attempts. Please try again shortly.');
      }
      // Generic message to avoid revealing whether an email exists
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password.');
    }

    const body: ApiSuccessResponse<AuthSessionResponse> = {
      data: {
        user: toSafeUserSummary(data.user),
        requiresEmailConfirmation: false,
      },
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleLogout(
  request: Request,
  createClient: () => Promise<AuthOperationClient> = createSupabaseServerClient as unknown as () => Promise<AuthOperationClient>
): Promise<NextResponse> {
  try {
    enforceRateLimit({
      key: `auth:logout:${getClientIdentifier(request)}`,
      limit: 20,
      windowMs: 60_000,
    });

    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to log out.');
    }

    const body: ApiSuccessResponse<LogoutResponse> = {
      data: { loggedOut: true },
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

async function defaultMeAuth(): Promise<MeAuthContext> {
  const auth = await requireAuth();
  return {
    user: auth.user,
    userId: auth.userId,
    supabase: auth.supabase as unknown as ProfileQueryClient,
  };
}

export async function handleGetMe(
  authenticate: () => Promise<MeAuthContext> = defaultMeAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    const profile = await getProfile({
      userId: auth.userId,
      supabase: auth.supabase,
    });

    const body: ApiSuccessResponse<CurrentUserResponse> = {
      data: {
        user: toSafeUserSummary(auth.user),
        profile,
      },
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
