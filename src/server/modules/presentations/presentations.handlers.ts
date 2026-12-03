import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/security/auth';
import { ApiError, toErrorResponse } from '@/server/security/errors';
import {
  defaultInMemoryRateLimiter,
  toRateLimitResponse,
  type RateLimiter,
} from '@/server/security/rate-limit';
import type {
  ApiSuccessResponse,
  CreatePresentationUploadUrlResponse,
  PresentationDetailResponse,
  PresentationStatusResponse,
} from '@/types/api';
import type { Presentation, ProcessingJobStatus } from '@/types/domain';
import {
  confirmPresentationUpload,
  createPresentationUploadUrl,
  deletePresentation,
  getPresentationDetail,
  getPresentationStatus,
  listPresentations,
  retryPresentationExtraction,
  type PresentationsAuthContext,
} from './presentations.service';

const WINDOW_MS = 60_000;

export const PRESENTATION_RATE_LIMITS = {
  createUploadUrl: { limit: 10, windowMs: WINDOW_MS },
  confirmUpload: { limit: 15, windowMs: WINDOW_MS },
  retryExtraction: { limit: 5, windowMs: WINDOW_MS },
  list: { limit: 60, windowMs: WINDOW_MS },
  detail: { limit: 60, windowMs: WINDOW_MS },
  status: { limit: 120, windowMs: WINDOW_MS },
  remove: { limit: 20, windowMs: WINDOW_MS },
} as const;

export interface PresentationHandlerDeps {
  authenticate?: () => Promise<PresentationsAuthContext>;
  rateLimiter?: RateLimiter;
  service?: {
    createPresentationUploadUrl: typeof createPresentationUploadUrl;
    listPresentations: typeof listPresentations;
    confirmPresentationUpload: typeof confirmPresentationUpload;
    getPresentationDetail: typeof getPresentationDetail;
    getPresentationStatus: typeof getPresentationStatus;
    retryPresentationExtraction: typeof retryPresentationExtraction;
    deletePresentation: typeof deletePresentation;
  };
}

async function defaultAuthenticate(): Promise<PresentationsAuthContext> {
  const auth = await requireAuth();
  return {
    userId: auth.userId,
    supabase: auth.supabase as unknown as PresentationsAuthContext['supabase'],
  };
}

function getService(deps?: PresentationHandlerDeps) {
  return (
    deps?.service ?? {
      createPresentationUploadUrl,
      listPresentations,
      confirmPresentationUpload,
      getPresentationDetail,
      getPresentationStatus,
      retryPresentationExtraction,
      deletePresentation,
    }
  );
}

async function checkUserRateLimit(
  rateLimiter: RateLimiter,
  userId: string,
  action: keyof typeof PRESENTATION_RATE_LIMITS
): Promise<NextResponse | null> {
  const policy = PRESENTATION_RATE_LIMITS[action];
  const decision = await rateLimiter.check({
    key: `presentations:${action}:${userId}`,
    limit: policy.limit,
    windowMs: policy.windowMs,
  });

  if (!decision.allowed) {
    return toRateLimitResponse(decision.retryAfterSeconds);
  }
  return null;
}

export async function handleCreatePresentationUpload(
  request: Request,
  deps?: PresentationHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'createUploadUrl');
    if (limited) return limited;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid JSON request body.');
    }

    const result = await getService(deps).createPresentationUploadUrl(auth, rawBody);
    const body: ApiSuccessResponse<CreatePresentationUploadUrlResponse> = { data: result };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleListPresentations(
  request: Request,
  deps?: PresentationHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'list');
    if (limited) return limited;

    const url = new URL(request.url);
    const rawQuery: Record<string, string | null> = {};
    for (const [k, v] of url.searchParams.entries()) {
      rawQuery[k] = v;
    }

    const allowedKeys = new Set(['page', 'limit', 'status']);
    for (const key of Object.keys(rawQuery)) {
      if (!allowedKeys.has(key)) {
        throw new ApiError(422, 'VALIDATION_ERROR', `Unsupported query parameter: '${key}'.`);
      }
    }

    const { presentations, meta } = await getService(deps).listPresentations(auth, rawQuery);
    const body: ApiSuccessResponse<Presentation[]> = {
      data: presentations,
      meta: {
        page: meta.page,
        limit: meta.limit,
        total: meta.total,
        totalPages: meta.totalPages,
      },
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

const emptyStrictBodySchema = z.object({}).strict();

async function assertEmptyOrEmptyObjectBody(request?: Request): Promise<void> {
  if (!request) return;
  const text = await request.text();
  if (!text.trim()) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid JSON request body.');
  }

  emptyStrictBodySchema.parse(parsed);
}

export async function handleConfirmPresentationUpload(
  presentationId: string,
  deps?: PresentationHandlerDeps,
  request?: Request
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'confirmUpload');
    if (limited) return limited;

    await assertEmptyOrEmptyObjectBody(request);
    const result = await getService(deps).confirmPresentationUpload(auth, presentationId);
    const status = result.jobStatus === 'completed' ? 200 : 202;
    const body: ApiSuccessResponse<{
      presentation: Presentation;
      jobStatus: ProcessingJobStatus | 'completed';
    }> = { data: result };

    return NextResponse.json(body, { status });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleGetPresentationDetail(
  presentationId: string,
  deps?: PresentationHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'detail');
    if (limited) return limited;

    const detail = await getService(deps).getPresentationDetail(auth, presentationId);
    const body: ApiSuccessResponse<PresentationDetailResponse> = { data: detail };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleGetPresentationStatus(
  presentationId: string,
  deps?: PresentationHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'status');
    if (limited) return limited;

    const status = await getService(deps).getPresentationStatus(auth, presentationId);
    const body: ApiSuccessResponse<PresentationStatusResponse> = { data: status };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleRetryPresentationExtraction(
  presentationId: string,
  deps?: PresentationHandlerDeps,
  request?: Request
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'retryExtraction');
    if (limited) return limited;

    await assertEmptyOrEmptyObjectBody(request);
    const result = await getService(deps).retryPresentationExtraction(auth, presentationId);
    const body: ApiSuccessResponse<{
      presentation: Presentation;
      jobStatus: ProcessingJobStatus;
    }> = { data: result };
    return NextResponse.json(body, { status: 202 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function handleDeletePresentation(
  presentationId: string,
  deps?: PresentationHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await (deps?.authenticate ?? defaultAuthenticate)();
    const limiter = deps?.rateLimiter ?? defaultInMemoryRateLimiter;
    const limited = await checkUserRateLimit(limiter, auth.userId, 'remove');
    if (limited) return limited;

    const result = await getService(deps).deletePresentation(auth, presentationId);
    const body: ApiSuccessResponse<{ deleted: true }> = { data: result };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
