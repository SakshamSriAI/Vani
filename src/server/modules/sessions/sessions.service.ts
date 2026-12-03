import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/security/auth';
import { ApiError, toErrorResponse } from '@/server/security/errors';
import { enforceRateLimit } from '@/server/security/rate-limit';
import type { ApiSuccessResponse, CreateSessionRequest } from '@/types/api';
import type {
  AudiencePersona,
  InteractionMode,
  PracticeSession,
  PresentationStatus,
  SessionMode,
  SessionStatus,
} from '@/types/domain';
import {
  PRESENTATION_STARTABLE_SESSION_STATUSES,
  STARTABLE_SESSION_STATUSES,
} from './session-lifecycle';

const SESSION_SELECT_COLUMNS =
  'id, user_id, presentation_id, title, session_mode, interaction_mode, persona, status, current_slide_number, impromptu_topic, duration_seconds, started_at, ended_at, created_at, updated_at';

export interface PracticeSessionRow {
  id: string;
  user_id: string;
  presentation_id: string | null;
  title: string;
  session_mode: SessionMode;
  interaction_mode: InteractionMode;
  persona: AudiencePersona;
  status: SessionStatus;
  current_slide_number: number | null;
  impromptu_topic: string | null;
  duration_seconds: number;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}

export const sessionIdSchema = z.string().uuid('Invalid session ID.');

export const createSessionSchema = z
  .object({
    title: z.string().trim().min(1, 'Session title is required.').max(140),
    sessionMode: z.enum(['practice', 'impromptu', 'presentation']),
    interactionMode: z.enum(['live_interaction', 'post_qa', 'full_simulation']).optional(),
    persona: z
      .enum(['strict_judge', 'curious_audience', 'investor_panel', 'academic_examiner'])
      .optional(),
    presentationId: z.string().uuid('Invalid presentation ID.').optional(),
    impromptuTopic: z.string().trim().min(1).max(300).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.sessionMode === 'presentation') {
      if (!data.presentationId) {
        ctx.addIssue({
          code: 'custom',
          path: ['presentationId'],
          message: 'presentationId is required when sessionMode is presentation.',
        });
      }
      if (data.impromptuTopic !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['impromptuTopic'],
          message: 'impromptuTopic must not be provided when sessionMode is presentation.',
        });
      }
    }

    if (data.sessionMode === 'impromptu' && data.presentationId !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['presentationId'],
        message: 'presentationId must not be provided when sessionMode is impromptu.',
      });
    }
  });

export const listSessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  mode: z.enum(['practice', 'impromptu', 'presentation']).optional(),
  status: z
    .enum([
      'created',
      'preparing',
      'ready',
      'active',
      'paused',
      'processing',
      'completed',
      'failed',
      'cancelled',
    ])
    .optional(),
});

export function mapSessionRow(row: PracticeSessionRow): PracticeSession {
  return {
    id: row.id,
    userId: row.user_id,
    presentationId: row.presentation_id,
    title: row.title,
    sessionMode: row.session_mode,
    interactionMode: row.interaction_mode,
    persona: row.persona,
    status: row.status,
    currentSlideNumber: row.current_slide_number,
    impromptuTopic: row.impromptu_topic,
    durationSeconds: row.duration_seconds,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface SessionsQueryClient {
  from: (table: 'practice_sessions' | 'presentations') => {
    select: (
      columns: string,
      options?: { count?: 'exact' }
    ) => {
      eq: (column: string, value: string) => unknown;
    };
    insert: (values: Record<string, unknown>) => {
      select: (columns: string) => {
        single: () => PromiseLike<{
          data: PracticeSessionRow | null;
          error: { message: string } | null;
        }>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          in: (column: string, values: readonly string[]) => {
            select: (columns: string) => {
              maybeSingle: () => PromiseLike<{
                data: PracticeSessionRow | null;
                error: { message: string } | null;
              }>;
            };
          };
        };
      };
    };
  };
}

export interface SessionsAuthContext {
  userId: string;
  supabase: SessionsQueryClient;
}

interface PresentationCheckRow {
  id: string;
  status: PresentationStatus;
}

export async function createSession(
  auth: SessionsAuthContext,
  rawInput: unknown
): Promise<PracticeSession> {
  const parsed: CreateSessionRequest = createSessionSchema.parse(rawInput);

  let initialStatus: SessionStatus = 'created';

  if (parsed.presentationId) {
    const presChain = auth.supabase
      .from('presentations')
      .select('id, status')
      .eq('id', parsed.presentationId) as {
      eq: (col: string, val: string) => {
        maybeSingle: () => PromiseLike<{
          data: PresentationCheckRow | null;
          error: { message: string } | null;
        }>;
      };
    };

    const { data: presentation, error: presError } = await presChain
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (presError) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to verify presentation.');
    }

    if (!presentation) {
      throw new ApiError(404, 'NOT_FOUND', 'Presentation not found.');
    }

    if (presentation.status === 'failed' || presentation.status === 'expired') {
      throw new ApiError(
        409,
        'INVALID_STATE_TRANSITION',
        'Cannot start a session with a failed or expired presentation.'
      );
    }

    if (presentation.status === 'pending_upload' || presentation.status === 'processing') {
      initialStatus = 'preparing';
    }
  }

  const { data, error } = await auth.supabase
    .from('practice_sessions')
    .insert({
      user_id: auth.userId,
      presentation_id: parsed.presentationId ?? null,
      title: parsed.title,
      session_mode: parsed.sessionMode,
      interaction_mode: parsed.interactionMode ?? 'post_qa',
      persona: parsed.persona ?? 'curious_audience',
      status: initialStatus,
      current_slide_number: parsed.presentationId ? 1 : null,
      impromptu_topic: parsed.impromptuTopic ?? null,
    })
    .select(SESSION_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to create practice session.');
  }

  return mapSessionRow(data);
}

export async function listSessions(
  auth: SessionsAuthContext,
  rawQuery: Record<string, string | null>
): Promise<{
  sessions: PracticeSession[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const query = listSessionsQuerySchema.parse({
    page: rawQuery.page ?? undefined,
    limit: rawQuery.limit ?? undefined,
    mode: rawQuery.mode ?? undefined,
    status: rawQuery.status ?? undefined,
  });

  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  interface FilterChain {
    eq: (col: string, val: string) => FilterChain;
    order: (col: string, opts: { ascending: boolean }) => FilterChain;
    range: (
      start: number,
      end: number
    ) => PromiseLike<{
      data: PracticeSessionRow[] | null;
      count: number | null;
      error: { message: string } | null;
    }>;
  }

  let chain = auth.supabase
    .from('practice_sessions')
    .select(SESSION_SELECT_COLUMNS, { count: 'exact' })
    .eq('user_id', auth.userId) as FilterChain;

  if (query.mode) {
    chain = chain.eq('session_mode', query.mode);
  }
  if (query.status) {
    chain = chain.eq('status', query.status);
  }

  const { data, count, error } = await chain
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to);

  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to list practice sessions.');
  }

  const total = count ?? 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    sessions: (data ?? []).map(mapSessionRow),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getSessionById(
  auth: SessionsAuthContext,
  rawSessionId: string
): Promise<PracticeSession> {
  const sessionId = sessionIdSchema.parse(rawSessionId);

  const chain = auth.supabase
    .from('practice_sessions')
    .select(SESSION_SELECT_COLUMNS)
    .eq('id', sessionId) as {
    eq: (col: string, val: string) => {
      maybeSingle: () => PromiseLike<{
        data: PracticeSessionRow | null;
        error: { message: string } | null;
      }>;
    };
  };

  const { data, error } = await chain.eq('user_id', auth.userId).maybeSingle();

  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retrieve practice session.');
  }

  if (!data) {
    throw new ApiError(404, 'NOT_FOUND', 'Practice session not found.');
  }

  return mapSessionRow(data);
}

export async function startSession(
  auth: SessionsAuthContext,
  rawSessionId: string
): Promise<PracticeSession> {
  const sessionId = sessionIdSchema.parse(rawSessionId);
  const current = await getSessionById(auth, sessionId);

  if (current.status === 'active') {
    return current;
  }

  let allowedStatuses = STARTABLE_SESSION_STATUSES;

  if (current.presentationId) {
    const presChain = auth.supabase
      .from('presentations')
      .select('id, status')
      .eq('id', current.presentationId) as {
      eq: (col: string, val: string) => {
        maybeSingle: () => PromiseLike<{
          data: PresentationCheckRow | null;
          error: { message: string } | null;
        }>;
      };
    };

    const { data: presentation, error: presError } = await presChain
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (presError) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to verify presentation.');
    }

    if (!presentation || presentation.status !== 'ready') {
      throw new ApiError(
        409,
        'INVALID_STATE_TRANSITION',
        'Presentation must be ready before starting the session.'
      );
    }

    allowedStatuses = PRESENTATION_STARTABLE_SESSION_STATUSES;
  }

  if (!allowedStatuses.includes(current.status)) {
    throw new ApiError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot start session from '${current.status}' status.`
    );
  }

  // Atomic conditional update: only transitions from allowed startable states
  const { data: updated, error: updateError } = await auth.supabase
    .from('practice_sessions')
    .update({
      status: 'active',
      started_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('user_id', auth.userId)
    .in('status', allowedStatuses)
    .select(SESSION_SELECT_COLUMNS)
    .maybeSingle();

  if (updateError) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to start practice session.');
  }

  if (updated) {
    return mapSessionRow(updated);
  }

  // Re-fetch to distinguish concurrent activation (idempotent 200) vs 409
  const existing = await getSessionById(auth, sessionId);
  if (existing.status === 'active') {
    return existing;
  }

  throw new ApiError(
    409,
    'INVALID_STATE_TRANSITION',
    `Cannot start session from '${existing.status}' status.`
  );
}

type AuthenticateFn = () => Promise<SessionsAuthContext>;

async function defaultSessionsAuth(): Promise<SessionsAuthContext> {
  const auth = await requireAuth();
  return {
    userId: auth.userId,
    supabase: auth.supabase as unknown as SessionsQueryClient,
  };
}

export async function handleCreateSession(
  request: Request,
  authenticate: AuthenticateFn = defaultSessionsAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `sessions:create:${auth.userId}`,
      limit: 15,
      windowMs: 60_000,
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid JSON request body.');
    }

    const session = await createSession(auth, rawBody);
    const body: ApiSuccessResponse<PracticeSession> = { data: session };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleListSessions(
  request: Request,
  authenticate: AuthenticateFn = defaultSessionsAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `sessions:list:${auth.userId}`,
      limit: 60,
      windowMs: 60_000,
    });

    const url = new URL(request.url);
    const result = await listSessions(auth, {
      page: url.searchParams.get('page'),
      limit: url.searchParams.get('limit'),
      mode: url.searchParams.get('mode'),
      status: url.searchParams.get('status'),
    });

    const body: ApiSuccessResponse<PracticeSession[]> = {
      data: result.sessions,
      meta: result.meta,
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleGetSession(
  sessionId: string,
  authenticate: AuthenticateFn = defaultSessionsAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `sessions:read:${auth.userId}`,
      limit: 60,
      windowMs: 60_000,
    });

    const session = await getSessionById(auth, sessionId);
    const body: ApiSuccessResponse<PracticeSession> = { data: session };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleStartSession(
  sessionId: string,
  authenticate: AuthenticateFn = defaultSessionsAuth
): Promise<NextResponse> {
  try {
    const auth = await authenticate();
    enforceRateLimit({
      key: `sessions:start:${auth.userId}`,
      limit: 20,
      windowMs: 60_000,
    });

    const session = await startSession(auth, sessionId);
    const body: ApiSuccessResponse<PracticeSession> = { data: session };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
