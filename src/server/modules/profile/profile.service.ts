import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/security/auth';
import { ApiError, toErrorResponse } from '@/server/security/errors';
import { enforceRateLimit } from '@/server/security/rate-limit';
import type { ApiSuccessResponse, UpdateProfileRequest } from '@/types/api';
import type { ExperienceLevel, PreferredTheme, Profile } from '@/types/domain';

const PROFILE_SELECT_COLUMNS =
  'id, display_name, speaking_goals, experience_level, preferred_theme, onboarding_completed, created_at, updated_at';

export interface ProfileRow {
  id: string;
  display_name: string;
  speaking_goals: string[];
  experience_level: ExperienceLevel;
  preferred_theme: PreferredTheme;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80).optional(),
    speakingGoals: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
    experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    preferredTheme: z.enum(['vintage_paper', 'midnight_editorial']).optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be provided.',
  });

export function mapProfileRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    speakingGoals: row.speaking_goals,
    experienceLevel: row.experience_level,
    preferredTheme: row.preferred_theme,
    onboardingCompleted: row.onboarding_completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ProfileQueryClient {
  from: (table: 'profiles') => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => PromiseLike<{
          data: ProfileRow | null;
          error: { message: string } | null;
        }>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (column: string, value: string) => {
        select: (columns: string) => {
          maybeSingle: () => PromiseLike<{
            data: ProfileRow | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
}

export interface ProfileAuthContext {
  userId: string;
  supabase: ProfileQueryClient;
}

export async function getProfile(auth: ProfileAuthContext): Promise<Profile> {
  const { data, error } = await auth.supabase
    .from('profiles')
    .select(PROFILE_SELECT_COLUMNS)
    .eq('id', auth.userId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retrieve profile.');
  }

  if (!data) {
    throw new ApiError(404, 'NOT_FOUND', 'Profile not found.');
  }

  return mapProfileRow(data);
}

export async function updateProfile(
  auth: ProfileAuthContext,
  rawInput: unknown
): Promise<Profile> {
  const parsed: UpdateProfileRequest = updateProfileSchema.parse(rawInput);

  const patch: Record<string, unknown> = {};
  if (parsed.displayName !== undefined) patch.display_name = parsed.displayName;
  if (parsed.speakingGoals !== undefined) {
    patch.speaking_goals = Array.from(new Set(parsed.speakingGoals));
  }
  if (parsed.experienceLevel !== undefined) patch.experience_level = parsed.experienceLevel;
  if (parsed.preferredTheme !== undefined) patch.preferred_theme = parsed.preferredTheme;
  if (parsed.onboardingCompleted !== undefined) {
    patch.onboarding_completed = parsed.onboardingCompleted;
  }

  const { data, error } = await auth.supabase
    .from('profiles')
    .update(patch)
    .eq('id', auth.userId)
    .select(PROFILE_SELECT_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to update profile.');
  }

  if (!data) {
    throw new ApiError(404, 'NOT_FOUND', 'Profile not found.');
  }

  return mapProfileRow(data);
}

type AuthenticateFn = () => Promise<ProfileAuthContext>;

async function defaultProfileAuth(): Promise<ProfileAuthContext> {
  const auth = await requireAuth();
  return {
    userId: auth.userId,
    supabase: auth.supabase as unknown as ProfileQueryClient,
  };
}

export async function handleGetProfile(
  authenticate: AuthenticateFn = defaultProfileAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `profile:read:${auth.userId}`,
      limit: 60,
      windowMs: 60_000,
    });
    const profile = await getProfile(auth);
    const body: ApiSuccessResponse<Profile> = { data: profile };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handlePatchProfile(
  request: Request,
  authenticate: AuthenticateFn = defaultProfileAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `profile:update:${auth.userId}`,
      limit: 20,
      windowMs: 60_000,
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid JSON request body.');
    }

    const profile = await updateProfile(auth, rawBody);
    const body: ApiSuccessResponse<Profile> = { data: profile };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
