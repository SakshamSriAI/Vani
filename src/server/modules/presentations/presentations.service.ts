import crypto from 'node:crypto';
import { z } from 'zod';
import { ApiError } from '@/server/security/errors';
import type {
  CreatePresentationUploadUrlResponse,
  PresentationDetailResponse,
  PresentationStatusResponse,
} from '@/types/api';
import {
  PRESENTATION_MAX_BYTES,
  type Presentation,
  type PresentationFileType,
  type PresentationSlide,
  type PresentationStatus,
  type ProcessingJobStatus,
} from '@/types/domain';
import {
  validatePresentationMetadata,
  validatePresentationSignature,
} from './file-validation';

const PRESENTATION_SELECT_COLUMNS =
  'id, user_id, title, file_name, file_type, file_size_bytes, storage_path, status, upload_expires_at, slide_count, deck_summary, key_claims, error_message, created_at, updated_at';

const PRESENTATION_STATUS_COLUMNS = 'id, status, slide_count, error_message';

const SLIDE_SELECT_COLUMNS =
  'id, presentation_id, user_id, slide_number, title, raw_text, speaker_notes, ai_summary, key_points, created_at';

const PRESENTATIONS_BUCKET = 'presentations';
const UPLOAD_EXPIRY_MS = 15 * 60 * 1000; // 15-minute logical confirmation deadline
const SIGNATURE_READ_BYTES = 16;

export interface PresentationRow {
  id: string;
  user_id: string;
  title: string;
  file_name: string;
  file_type: PresentationFileType;
  file_size_bytes: number;
  storage_path: string;
  status: PresentationStatus;
  upload_expires_at: string;
  slide_count: number | null;
  deck_summary: string | null;
  key_claims: unknown;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface PresentationSlideRow {
  id: string;
  presentation_id: string;
  user_id: string;
  slide_number: number;
  title: string | null;
  raw_text: string;
  speaker_notes: string | null;
  ai_summary: string | null;
  key_points: unknown;
  created_at: string;
}

export interface ProcessingJobRow {
  id: string;
  status: ProcessingJobStatus;
  attempt_count: number;
  max_attempts: number;
}

export const presentationIdSchema = z.string().uuid('Invalid presentation ID.');

export const createUploadUrlSchema = z
  .object({
    fileName: z.string().min(1, 'Filename is required.').max(255),
    fileType: z.string().min(1, 'File type is required.'),
    fileSizeBytes: z.number(),
    title: z.string().trim().min(1).max(140).optional(),
  })
  .strict();

export const listPresentationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z
    .enum(['pending_upload', 'processing', 'ready', 'failed', 'expired'])
    .optional(),
});

export function mapPresentationRow(row: PresentationRow): Presentation {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    fileName: row.file_name,
    fileType: row.file_type,
    fileSizeBytes: row.file_size_bytes,
    storagePath: row.storage_path,
    status: row.status,
    uploadExpiresAt: row.upload_expires_at,
    slideCount: row.slide_count,
    deckSummary: row.deck_summary,
    keyClaims: Array.isArray(row.key_claims)
      ? row.key_claims.filter((c): c is string => typeof c === 'string')
      : [],
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSlideRow(row: PresentationSlideRow): PresentationSlide {
  return {
    id: row.id,
    presentationId: row.presentation_id,
    userId: row.user_id,
    slideNumber: row.slide_number,
    title: row.title,
    rawText: row.raw_text,
    speakerNotes: row.speaker_notes,
    aiSummary: row.ai_summary,
    keyPoints: Array.isArray(row.key_points)
      ? row.key_points.filter((p): p is string => typeof p === 'string')
      : [],
    createdAt: row.created_at,
  };
}

export interface StorageErrorLike {
  message: string;
  statusCode?: string | number;
  status?: number;
  code?: string;
}

export interface PresentationsStorageBucket {
  createSignedUploadUrl: (
    path: string,
    options?: { upsert: boolean }
  ) => Promise<{
    data: { signedUrl: string; token: string; path: string } | null;
    error: StorageErrorLike | null;
  }>;
  createSignedUrl: (
    path: string,
    expiresIn: number
  ) => Promise<{
    data: { signedUrl: string } | null;
    error: StorageErrorLike | null;
  }>;
  info: (path: string) => Promise<{
    data: { size?: number; contentType?: string } | null;
    error: StorageErrorLike | null;
  }>;
  remove: (paths: string[]) => Promise<{
    data: unknown[] | null;
    error: StorageErrorLike | null;
  }>;
}

export interface PresentationsSupabaseClient {
  from: (table: 'presentations' | 'presentation_slides') => {
    select: (
      columns: string,
      options?: { count?: 'exact' }
    ) => {
      eq: (column: string, value: string) => unknown;
    };
    insert: (values: Record<string, unknown>) => {
      select: (columns: string) => {
        single: () => PromiseLike<{
          data: PresentationRow | null;
          error: { message: string } | null;
        }>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => PromiseLike<{
          error: { message: string } | null;
        }>;
      };
    };
    delete: () => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => PromiseLike<{
          error: { message: string } | null;
        }>;
      };
    };
  };
  rpc: (
    fn: 'enqueue_presentation_extraction' | 'retry_failed_job',
    args: Record<string, unknown>
  ) => PromiseLike<{
    data: ProcessingJobRow | null;
    error: { message: string; code?: string } | null;
  }>;
  storage: {
    from: (bucket: string) => PresentationsStorageBucket;
  };
}

export interface PresentationsAuthContext {
  userId: string;
  supabase: PresentationsSupabaseClient;
}

export type ReadStorageHeaderBytesFn = (
  storage: PresentationsStorageBucket,
  storagePath: string
) => Promise<Uint8Array>;

function isStorageNotFoundError(err: StorageErrorLike | null): boolean {
  if (!err) return false;
  if (err.code === 'NoSuchKey' || err.status === 404 || err.statusCode === '404' || err.statusCode === 404) {
    return true;
  }
  return err.message.toLowerCase().includes('not found');
}

/**
 * Reads only the leading 16 bytes of a stored object using a short-lived signed URL
 * and an HTTP Range request so 25 MB files are not buffered in serverless memory.
 */
export async function defaultReadStorageHeaderBytes(
  storage: PresentationsStorageBucket,
  storagePath: string
): Promise<Uint8Array> {
  const { data, error } = await storage.createSignedUrl(storagePath, 60);
  if (error || !data?.signedUrl) {
    throw new ApiError(502, 'INTERNAL_ERROR', 'Failed to read uploaded presentation for verification.');
  }

  const response = await fetch(data.signedUrl, {
    headers: {
      Range: `bytes=0-${SIGNATURE_READ_BYTES - 1}`,
    },
  });

  if (!response.ok && response.status !== 206) {
    throw new ApiError(502, 'INTERNAL_ERROR', 'Failed to inspect uploaded presentation header.');
  }

  const buffer = await response.arrayBuffer();
  return new Uint8Array(buffer).subarray(0, SIGNATURE_READ_BYTES);
}

async function fetchOwnedPresentation(
  auth: PresentationsAuthContext,
  presentationId: string
): Promise<PresentationRow> {
  const chain = auth.supabase
    .from('presentations')
    .select(PRESENTATION_SELECT_COLUMNS)
    .eq('id', presentationId) as {
    eq: (col: string, val: string) => {
      maybeSingle: () => PromiseLike<{
        data: PresentationRow | null;
        error: { message: string } | null;
      }>;
    };
  };

  const { data, error } = await chain.eq('user_id', auth.userId).maybeSingle();
  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retrieve presentation.');
  }
  if (!data) {
    throw new ApiError(404, 'NOT_FOUND', 'Presentation not found.');
  }
  return data;
}

async function markPresentationFailedAndCleanup(
  auth: PresentationsAuthContext,
  presentationId: string,
  storagePath: string,
  reason: string
): Promise<void> {
  // Best-effort removal of invalid uploaded object
  try {
    await auth.supabase.storage.from(PRESENTATIONS_BUCKET).remove([storagePath]);
  } catch {
    // Ignore storage cleanup error; still mark DB row failed
  }

  await auth.supabase
    .from('presentations')
    .update({ status: 'failed', error_message: reason })
    .eq('id', presentationId)
    .eq('user_id', auth.userId);
}

/**
 * Reserves a presentation row (`pending_upload`) and issues a user-scoped signed upload URL.
 * Cleans up the DB reservation if signed URL creation fails.
 */
export async function createPresentationUploadUrl(
  auth: PresentationsAuthContext,
  rawInput: unknown
): Promise<CreatePresentationUploadUrlResponse> {
  const parsed = createUploadUrlSchema.parse(rawInput);
  const validated = validatePresentationMetadata({
    fileName: parsed.fileName,
    fileType: parsed.fileType,
    fileSizeBytes: parsed.fileSizeBytes,
  });

  const presentationId = crypto.randomUUID();
  const storagePath = `${auth.userId}/${presentationId}/${validated.sanitizedName}`;
  const expiresAt = new Date(Date.now() + UPLOAD_EXPIRY_MS).toISOString();
  const derivedTitle =
    parsed.title ?? validated.sanitizedName.replace(/\.(pdf|pptx)$/i, '');

  const { data: inserted, error: insertError } = await auth.supabase
    .from('presentations')
    .insert({
      id: presentationId,
      user_id: auth.userId,
      title: derivedTitle,
      file_name: validated.sanitizedName,
      file_type: validated.fileType,
      file_size_bytes: validated.fileSizeBytes,
      storage_path: storagePath,
      status: 'pending_upload',
      upload_expires_at: expiresAt,
    })
    .select(PRESENTATION_SELECT_COLUMNS)
    .single();

  if (insertError || !inserted) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to reserve presentation upload.');
  }

  const { data: signedData, error: signError } = await auth.supabase.storage
    .from(PRESENTATIONS_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (signError || !signedData?.signedUrl) {
    // Clean up reservation so failed URL generation does not leave an orphan pending_upload row
    await auth.supabase
      .from('presentations')
      .delete()
      .eq('id', presentationId)
      .eq('user_id', auth.userId);

    throw new ApiError(502, 'INTERNAL_ERROR', 'Failed to create signed upload URL.');
  }

  return {
    presentationId,
    uploadUrl: signedData.signedUrl,
    storagePath,
    expiresAt,
  };
}

/**
 * Verifies an uploaded presentation in private Storage (existence, size, magic-byte signature)
 * and atomically enqueues extraction via `enqueue_presentation_extraction`.
 */
export async function confirmPresentationUpload(
  auth: PresentationsAuthContext,
  rawPresentationId: string,
  readHeaderBytes: ReadStorageHeaderBytesFn = defaultReadStorageHeaderBytes
): Promise<{ presentation: Presentation; jobStatus: ProcessingJobStatus | 'completed' }> {
  const presentationId = presentationIdSchema.parse(rawPresentationId);
  const current = await fetchOwnedPresentation(auth, presentationId);

  // Idempotent handling for repeated confirmations
  if (current.status === 'processing' || current.status === 'ready') {
    return {
      presentation: mapPresentationRow(current),
      jobStatus: current.status === 'ready' ? 'completed' : 'queued',
    };
  }

  if (current.status === 'failed' || current.status === 'expired') {
    throw new ApiError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot confirm presentation in '${current.status}' status.`
    );
  }

  if (Date.now() > Date.parse(current.upload_expires_at)) {
    await auth.supabase
      .from('presentations')
      .update({
        status: 'expired',
        error_message: 'Upload confirmation window expired.',
      })
      .eq('id', presentationId)
      .eq('user_id', auth.userId);

    throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Upload reservation has expired.');
  }

  const bucket = auth.supabase.storage.from(PRESENTATIONS_BUCKET);
  const { data: objectInfo, error: infoError } = await bucket.info(current.storage_path);

  if (infoError) {
    if (isStorageNotFoundError(infoError)) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Uploaded file was not found in storage.');
    }
    throw new ApiError(502, 'INTERNAL_ERROR', 'Failed to verify uploaded file metadata.');
  }

  if (!objectInfo || typeof objectInfo.size !== 'number') {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Uploaded file metadata is incomplete.');
  }

  if (objectInfo.size <= 0 || objectInfo.size > PRESENTATION_MAX_BYTES) {
    await markPresentationFailedAndCleanup(
      auth,
      presentationId,
      current.storage_path,
      'Uploaded file size is invalid or exceeds 25 MB.'
    );
    throw new ApiError(
      objectInfo.size > PRESENTATION_MAX_BYTES ? 413 : 422,
      objectInfo.size > PRESENTATION_MAX_BYTES ? 'FILE_TOO_LARGE' : 'VALIDATION_ERROR',
      'Uploaded file size is invalid or exceeds 25 MB.'
    );
  }

  if (objectInfo.size !== current.file_size_bytes) {
    await markPresentationFailedAndCleanup(
      auth,
      presentationId,
      current.storage_path,
      'Uploaded file size does not match reserved metadata.'
    );
    throw new ApiError(
      422,
      'VALIDATION_ERROR',
      'Uploaded file size does not match reserved metadata.'
    );
  }

  const headerBytes = await readHeaderBytes(bucket, current.storage_path);
  try {
    validatePresentationSignature(headerBytes, current.file_type);
  } catch (err) {
    const reason =
      err instanceof ApiError ? err.message : 'Uploaded file signature is invalid.';
    await markPresentationFailedAndCleanup(auth, presentationId, current.storage_path, reason);
    throw err;
  }

  const { data: job, error: rpcError } = await auth.supabase.rpc(
    'enqueue_presentation_extraction',
    { p_presentation_id: presentationId }
  );

  if (rpcError || !job) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to enqueue presentation extraction.');
  }

  const updated = await fetchOwnedPresentation(auth, presentationId);
  return {
    presentation: mapPresentationRow(updated),
    jobStatus: job.status,
  };
}

export async function listPresentations(
  auth: PresentationsAuthContext,
  rawQuery: Record<string, string | null>
): Promise<{
  presentations: Presentation[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const query = listPresentationsQuerySchema.parse({
    page: rawQuery.page ?? undefined,
    limit: rawQuery.limit ?? undefined,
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
      data: PresentationRow[] | null;
      count: number | null;
      error: { message: string } | null;
    }>;
  }

  let chain = auth.supabase
    .from('presentations')
    .select(PRESENTATION_SELECT_COLUMNS, { count: 'exact' })
    .eq('user_id', auth.userId) as FilterChain;

  if (query.status) {
    chain = chain.eq('status', query.status);
  }

  const { data, count, error } = await chain
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to);

  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to list presentations.');
  }

  const total = count ?? 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    presentations: (data ?? []).map(mapPresentationRow),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getPresentationDetail(
  auth: PresentationsAuthContext,
  rawPresentationId: string
): Promise<PresentationDetailResponse> {
  const presentationId = presentationIdSchema.parse(rawPresentationId);
  const presentationRow = await fetchOwnedPresentation(auth, presentationId);

  interface SlideChain {
    eq: (col: string, val: string) => SlideChain;
    order: (
      col: string,
      opts: { ascending: boolean }
    ) => PromiseLike<{
      data: PresentationSlideRow[] | null;
      error: { message: string } | null;
    }>;
  }

  const slideChain = auth.supabase
    .from('presentation_slides')
    .select(SLIDE_SELECT_COLUMNS)
    .eq('presentation_id', presentationId) as SlideChain;

  const { data: slideRows, error: slideError } = await slideChain
    .eq('user_id', auth.userId)
    .order('slide_number', { ascending: true });

  if (slideError) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retrieve presentation slides.');
  }

  return {
    presentation: mapPresentationRow(presentationRow),
    slides: (slideRows ?? []).map(mapSlideRow),
  };
}

export async function getPresentationStatus(
  auth: PresentationsAuthContext,
  rawPresentationId: string
): Promise<PresentationStatusResponse> {
  const presentationId = presentationIdSchema.parse(rawPresentationId);

  const chain = auth.supabase
    .from('presentations')
    .select(PRESENTATION_STATUS_COLUMNS)
    .eq('id', presentationId) as {
    eq: (col: string, val: string) => {
      maybeSingle: () => PromiseLike<{
        data: Pick<PresentationRow, 'id' | 'status' | 'slide_count' | 'error_message'> | null;
        error: { message: string } | null;
      }>;
    };
  };

  const { data, error } = await chain.eq('user_id', auth.userId).maybeSingle();
  if (error) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retrieve presentation status.');
  }
  if (!data) {
    throw new ApiError(404, 'NOT_FOUND', 'Presentation not found.');
  }

  return {
    id: data.id,
    status: data.status,
    slideCount: data.slide_count,
    errorMessage: data.error_message,
  };
}

export async function retryPresentationExtraction(
  auth: PresentationsAuthContext,
  rawPresentationId: string
): Promise<{ presentation: Presentation; jobStatus: ProcessingJobStatus }> {
  const presentationId = presentationIdSchema.parse(rawPresentationId);
  const current = await fetchOwnedPresentation(auth, presentationId);

  if (current.status !== 'failed') {
    throw new ApiError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot retry presentation in '${current.status}' status.`
    );
  }

  const { data: job, error: rpcError } = await auth.supabase.rpc('retry_failed_job', {
    p_job_type: 'presentation_extract',
    p_target_id: presentationId,
  });

  if (rpcError || !job) {
    const msg = rpcError?.message ?? '';
    if (msg.includes('MAX_ATTEMPTS_EXCEEDED')) {
      throw new ApiError(429, 'RATE_LIMITED', 'Maximum retry attempts exceeded.');
    }
    if (msg.includes('INVALID_STATE_TRANSITION')) {
      throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Extraction job is not in a retryable failed state.');
    }
    if (msg.includes('NOT_FOUND')) {
      throw new ApiError(404, 'NOT_FOUND', 'Extraction job not found.');
    }
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to retry presentation extraction.');
  }

  const updated = await fetchOwnedPresentation(auth, presentationId);
  return {
    presentation: mapPresentationRow(updated),
    jobStatus: job.status,
  };
}

/**
 * Safely deletes a presentation:
 * 1. Verifies ownership.
 * 2. Deletes the Storage object first (missing object is treated as recoverable).
 * 3. Aborts DB deletion if Storage removal fails with a non-404 error.
 * 4. Deletes the DB row (cascades slides/jobs; sets linked practice_sessions.presentation_id = NULL).
 *
 * Partial-failure note: If Storage removal succeeds but DB deletion fails, the DB row remains
 * intact so a subsequent DELETE call recovers cleanly when Storage returns not-found.
 */
export async function deletePresentation(
  auth: PresentationsAuthContext,
  rawPresentationId: string
): Promise<{ deleted: true }> {
  const presentationId = presentationIdSchema.parse(rawPresentationId);
  const current = await fetchOwnedPresentation(auth, presentationId);

  const { error: removeError } = await auth.supabase.storage
    .from(PRESENTATIONS_BUCKET)
    .remove([current.storage_path]);

  if (removeError && !isStorageNotFoundError(removeError)) {
    throw new ApiError(502, 'INTERNAL_ERROR', 'Failed to remove presentation file from storage.');
  }

  const { error: deleteError } = await auth.supabase
    .from('presentations')
    .delete()
    .eq('id', presentationId)
    .eq('user_id', auth.userId);

  if (deleteError) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to delete presentation record.');
  }

  return { deleted: true };
}
