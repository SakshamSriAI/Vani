import assert from 'node:assert/strict';
import test from 'node:test';
import { PRESENTATION_MAX_BYTES } from '../../types/domain';
import {
  confirmPresentationUpload,
  createPresentationUploadUrl,
  deletePresentation,
  getPresentationDetail,
  getPresentationStatus,
  listPresentations,
  retryPresentationExtraction,
  type PresentationRow,
  type PresentationsAuthContext,
  type PresentationsStorageBucket,
  type PresentationsSupabaseClient,
  type PresentationSlideRow,
  type ProcessingJobRow,
  type StorageErrorLike,
} from '../modules/presentations/presentations.service';
import { ApiError } from '../security/errors';

const PRES_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = 'user-111';

function makePresentationRow(overrides?: Partial<PresentationRow>): PresentationRow {
  return {
    id: PRES_ID,
    user_id: USER_ID,
    title: 'Keynote',
    file_name: 'keynote.pdf',
    file_type: 'pdf',
    file_size_bytes: 1024,
    storage_path: `${USER_ID}/${PRES_ID}/keynote.pdf`,
    status: 'pending_upload',
    upload_expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
    slide_count: null,
    deck_summary: null,
    key_claims: [],
    error_message: null,
    created_at: '2026-12-03T12:00:00.000Z',
    updated_at: '2026-12-03T12:00:00.000Z',
    ...overrides,
  };
}

function makeSlideRow(slideNumber: number): PresentationSlideRow {
  return {
    id: `slide-${slideNumber}`,
    presentation_id: PRES_ID,
    user_id: USER_ID,
    slide_number: slideNumber,
    title: `Slide ${slideNumber}`,
    raw_text: `Content ${slideNumber}`,
    speaker_notes: null,
    ai_summary: null,
    key_points: [],
    created_at: '2026-12-03T12:00:00.000Z',
  };
}

function createMockPresentationsAuth(options?: {
  userId?: string;
  insertResult?: { data: PresentationRow | null; error: { message: string } | null };
  getResults?: Array<{ data: PresentationRow | null; error: { message: string } | null }>;
  listResult?: { data: PresentationRow[] | null; count: number | null; error: { message: string } | null };
  slidesResult?: { data: PresentationSlideRow[] | null; error: { message: string } | null };
  deleteDbResult?: { error: { message: string } | null };
  rpcResult?: { data: ProcessingJobRow | null; error: { message: string; code?: string } | null };
  signedUploadResult?: { data: { signedUrl: string; token: string; path: string } | null; error: StorageErrorLike | null };
  infoResult?: { data: { size?: number; contentType?: string } | null; error: StorageErrorLike | null };
  removeResult?: { data: unknown[] | null; error: StorageErrorLike | null };
  onInsert?: (values: Record<string, unknown>) => void;
  onUpdate?: (values: Record<string, unknown>) => void;
  onDeleteDb?: () => void;
  onRemoveStorage?: (paths: string[]) => void;
  onEq?: (table: string, col: string, val: string) => void;
  onRpc?: (fn: string, args: Record<string, unknown>) => void;
}): PresentationsAuthContext {
  const userId = options?.userId ?? USER_ID;
  let getCallIndex = 0;

  const bucket: PresentationsStorageBucket = {
    createSignedUploadUrl: async (path) =>
      options?.signedUploadResult ?? {
        data: { signedUrl: `https://storage.example/upload/${path}`, token: 'tok', path },
        error: null,
      },
    createSignedUrl: async (path) => ({
      data: { signedUrl: `https://storage.example/read/${path}` },
      error: null,
    }),
    info: async () =>
      options?.infoResult ?? {
        data: { size: 1024, contentType: 'application/pdf' },
        error: null,
      },
    remove: async (paths) => {
      options?.onRemoveStorage?.(paths);
      return options?.removeResult ?? { data: [], error: null };
    },
  };

  const supabase: PresentationsSupabaseClient = {
    from: (table) => ({
      select: () => ({
        eq: (col, val) => {
          options?.onEq?.(table, col, val);
          if (table === 'presentation_slides') {
            return {
              eq: (c2: string, v2: string) => {
                options?.onEq?.(table, c2, v2);
                return {
                  order: async () =>
                    options?.slidesResult ?? {
                      data: [makeSlideRow(1), makeSlideRow(2)],
                      error: null,
                    },
                };
              },
            };
          }

          const chain = {
            eq: (c2: string, v2: string) => {
              options?.onEq?.(table, c2, v2);
              return chain;
            },
            order: () => chain,
            range: async () =>
              options?.listResult ?? {
                data: [makePresentationRow()],
                count: 1,
                error: null,
              },
            maybeSingle: async () => {
              const queue = options?.getResults;
              if (queue && queue.length > 0) {
                const idx = Math.min(getCallIndex, queue.length - 1);
                getCallIndex += 1;
                return queue[idx];
              }
              return { data: makePresentationRow(), error: null };
            },
          };
          return chain;
        },
      }),
      insert: (values) => {
        options?.onInsert?.(values);
        return {
          select: () => ({
            single: async () =>
              options?.insertResult ?? {
                data: makePresentationRow(),
                error: null,
              },
          }),
        };
      },
      update: (values) => {
        options?.onUpdate?.(values);
        return {
          eq: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      },
      delete: () => ({
        eq: () => ({
          eq: async () => {
            options?.onDeleteDb?.();
            return options?.deleteDbResult ?? { error: null };
          },
        }),
      }),
    }),
    rpc: async (fn, args) => {
      options?.onRpc?.(fn, args);
      return (
        options?.rpcResult ?? {
          data: { id: 'job-1', status: 'queued', attempt_count: 0, max_attempts: 3 },
          error: null,
        }
      );
    },
    storage: {
      from: () => bucket,
    },
  };

  return { userId, supabase };
}

// --- Upload Reservation Tests ---

test('createPresentationUploadUrl reserves PDF & PPTX with server-generated user-scoped path', async () => {
  let capturedInsert: Record<string, unknown> = {};
  const auth = createMockPresentationsAuth({
    onInsert: (vals) => {
      capturedInsert = vals;
    },
  });

  const pdfRes = await createPresentationUploadUrl(auth, {
    fileName: '../../My Deck.pdf',
    fileType: 'pdf',
    fileSizeBytes: 2048,
    title: 'My Keynote',
  });
  assert.equal(pdfRes.storagePath.startsWith(`${USER_ID}/${pdfRes.presentationId}/My-Deck.pdf`), true);
  assert.equal(capturedInsert.status, 'pending_upload');
  assert.equal(capturedInsert.user_id, USER_ID);

  const pptxRes = await createPresentationUploadUrl(auth, {
    fileName: 'slides.pptx',
    fileType: 'pptx',
    fileSizeBytes: 4096,
  });
  assert.equal(pptxRes.storagePath.endsWith('/slides.pptx'), true);
});

test('createPresentationUploadUrl rejects invalid metadata and cleans up DB row on signed URL failure', async () => {
  let deletedOnFailure = false;
  const auth = createMockPresentationsAuth({
    signedUploadResult: { data: null, error: { message: 'storage unavailable' } },
    onDeleteDb: () => {
      deletedOnFailure = true;
    },
  });

  await assert.rejects(
    () =>
      createPresentationUploadUrl(auth, {
        fileName: 'legacy.ppt',
        fileType: 'ppt',
        fileSizeBytes: 1024,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 415
  );

  await assert.rejects(
    () =>
      createPresentationUploadUrl(auth, {
        fileName: 'empty.pdf',
        fileType: 'pdf',
        fileSizeBytes: 0,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );

  await assert.rejects(
    () =>
      createPresentationUploadUrl(auth, {
        fileName: 'huge.pdf',
        fileType: 'pdf',
        fileSizeBytes: PRESENTATION_MAX_BYTES + 1,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 413
  );

  await assert.rejects(
    () =>
      createPresentationUploadUrl(auth, {
        fileName: 'valid.pdf',
        fileType: 'pdf',
        fileSizeBytes: 1024,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 502
  );
  assert.equal(deletedOnFailure, true);
});

// --- Confirmation Tests ---

test('confirmPresentationUpload verifies size & signature and enqueues extraction', async () => {
  let rpcCalled = false;
  const auth = createMockPresentationsAuth({
    getResults: [
      { data: makePresentationRow({ status: 'pending_upload', file_size_bytes: 1024 }), error: null },
      { data: makePresentationRow({ status: 'processing', file_size_bytes: 1024 }), error: null },
    ],
    onRpc: (fn) => {
      if (fn === 'enqueue_presentation_extraction') rpcCalled = true;
    },
  });

  const res = await confirmPresentationUpload(auth, PRES_ID, async () =>
    Buffer.from('%PDF-1.7\n', 'ascii')
  );
  assert.equal(rpcCalled, true);
  assert.equal(res.presentation.status, 'processing');
  assert.equal(res.jobStatus, 'queued');
});

test('confirmPresentationUpload handles idempotent repeat and expired reservations', async () => {
  let infoCalled = false;
  const repeatAuth = createMockPresentationsAuth({
    getResults: [{ data: makePresentationRow({ status: 'processing' }), error: null }],
  });
  const repeatRes = await confirmPresentationUpload(repeatAuth, PRES_ID, async () => {
    infoCalled = true;
    return new Uint8Array();
  });
  assert.equal(infoCalled, false);
  assert.equal(repeatRes.presentation.status, 'processing');

  let updatedStatus = '';
  const expiredAuth = createMockPresentationsAuth({
    getResults: [
      {
        data: makePresentationRow({
          status: 'pending_upload',
          upload_expires_at: new Date(Date.now() - 60_000).toISOString(),
        }),
        error: null,
      },
    ],
    onUpdate: (vals) => {
      updatedStatus = String(vals.status);
    },
  });
  await assert.rejects(
    () => confirmPresentationUpload(expiredAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );
  assert.equal(updatedStatus, 'expired');
});

test('confirmPresentationUpload rejects missing object, size mismatch, bad signatures, and cleans up invalid files', async () => {
  // Missing object
  const missingAuth = createMockPresentationsAuth({
    infoResult: { data: null, error: { message: 'Not found', code: 'NoSuchKey', status: 404 } },
  });
  await assert.rejects(
    () => confirmPresentationUpload(missingAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );

  // Size mismatch -> removes Storage object & marks failed
  let removedOnMismatch = false;
  let markedFailed = false;
  const sizeMismatchAuth = createMockPresentationsAuth({
    infoResult: { data: { size: 9999 }, error: null },
    onRemoveStorage: () => {
      removedOnMismatch = true;
    },
    onUpdate: (vals) => {
      if (vals.status === 'failed') markedFailed = true;
    },
  });
  await assert.rejects(
    () => confirmPresentationUpload(sizeMismatchAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );
  assert.equal(removedOnMismatch, true);
  assert.equal(markedFailed, true);

  // Invalid PDF signature -> cleanup & failed
  let removedOnBadSig = false;
  const badPdfAuth = createMockPresentationsAuth({
    onRemoveStorage: () => {
      removedOnBadSig = true;
    },
  });
  await assert.rejects(
    () =>
      confirmPresentationUpload(badPdfAuth, PRES_ID, async () =>
        Buffer.from('NOT-A-PDF', 'ascii')
      ),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );
  assert.equal(removedOnBadSig, true);

  // Invalid PPTX ZIP signature -> cleanup & failed
  let removedOnBadPptx = false;
  const badPptxAuth = createMockPresentationsAuth({
    getResults: [{ data: makePresentationRow({ file_type: 'pptx' }), error: null }],
    onRemoveStorage: () => {
      removedOnBadPptx = true;
    },
  });
  await assert.rejects(
    () =>
      confirmPresentationUpload(badPptxAuth, PRES_ID, async () =>
        Buffer.from('%PDF-1.7', 'ascii')
      ),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );
  assert.equal(removedOnBadPptx, true);

  // Enqueue RPC failure -> 500
  const rpcFailAuth = createMockPresentationsAuth({
    rpcResult: { data: null, error: { message: 'rpc failed' } },
  });
  await assert.rejects(
    () =>
      confirmPresentationUpload(rpcFailAuth, PRES_ID, async () =>
        Buffer.from('%PDF-1.7', 'ascii')
      ),
    (err: unknown) => err instanceof ApiError && err.status === 500
  );
});

// --- Retrieval Tests ---

test('listPresentations, getPresentationDetail, and getPresentationStatus enforce ownership and clean shapes', async () => {
  let scopedUser = '';
  const emptyAuth = createMockPresentationsAuth({
    listResult: { data: [], count: 0, error: null },
    onEq: (table, col, val) => {
      if (table === 'presentations' && col === 'user_id') scopedUser = val;
    },
  });
  const emptyList = await listPresentations(emptyAuth, { page: '1', limit: '10' });
  assert.equal(scopedUser, USER_ID);
  assert.equal(emptyList.presentations.length, 0);
  assert.deepEqual(emptyList.meta, { page: 1, limit: 10, total: 0, totalPages: 0 });

  // Missing/unowned -> 404
  const missingAuth = createMockPresentationsAuth({
    getResults: [{ data: null, error: null }],
  });
  await assert.rejects(
    () => getPresentationDetail(missingAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 404
  );

  // Detail includes ordered slides
  const detailAuth = createMockPresentationsAuth({
    getResults: [{ data: makePresentationRow({ status: 'ready', slide_count: 2 }), error: null }],
  });
  const detail = await getPresentationDetail(detailAuth, PRES_ID);
  assert.equal(detail.slides.length, 2);
  assert.equal(detail.slides[0].slideNumber, 1);
  assert.equal(detail.slides[1].slideNumber, 2);

  // Status returns only lightweight tracking fields
  const status = await getPresentationStatus(detailAuth, PRES_ID);
  assert.deepEqual(Object.keys(status).sort(), ['errorMessage', 'id', 'slideCount', 'status']);
});

// --- Retry Tests ---

test('retryPresentationExtraction retries failed jobs and rejects non-failed or maxed jobs', async () => {
  const okAuth = createMockPresentationsAuth({
    getResults: [
      { data: makePresentationRow({ status: 'failed' }), error: null },
      { data: makePresentationRow({ status: 'processing' }), error: null },
    ],
  });
  const retried = await retryPresentationExtraction(okAuth, PRES_ID);
  assert.equal(retried.presentation.status, 'processing');
  assert.equal(retried.jobStatus, 'queued');

  const readyAuth = createMockPresentationsAuth({
    getResults: [{ data: makePresentationRow({ status: 'ready' }), error: null }],
  });
  await assert.rejects(
    () => retryPresentationExtraction(readyAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 409
  );

  const maxedAuth = createMockPresentationsAuth({
    getResults: [{ data: makePresentationRow({ status: 'failed' }), error: null }],
    rpcResult: { data: null, error: { message: 'MAX_ATTEMPTS_EXCEEDED' } },
  });
  await assert.rejects(
    () => retryPresentationExtraction(maxedAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 429
  );
});

// --- Deletion Tests ---

test('deletePresentation handles normal delete, missing Storage object, Storage failure, and DB failure', async () => {
  // Normal delete
  let storageRemoved = false;
  let dbDeleted = false;
  const okAuth = createMockPresentationsAuth({
    onRemoveStorage: () => {
      storageRemoved = true;
    },
    onDeleteDb: () => {
      dbDeleted = true;
    },
  });
  const okRes = await deletePresentation(okAuth, PRES_ID);
  assert.deepEqual(okRes, { deleted: true });
  assert.equal(storageRemoved, true);
  assert.equal(dbDeleted, true);

  // Missing Storage object -> recoverable -> DB still deleted
  let dbDeletedWhenMissing = false;
  const missingStorageAuth = createMockPresentationsAuth({
    removeResult: { data: null, error: { message: 'Object not found', status: 404 } },
    onDeleteDb: () => {
      dbDeletedWhenMissing = true;
    },
  });
  await deletePresentation(missingStorageAuth, PRES_ID);
  assert.equal(dbDeletedWhenMissing, true);

  // Storage failure -> DB deletion prevented
  let dbDeletedOnStorageFail = false;
  const storageFailAuth = createMockPresentationsAuth({
    removeResult: { data: null, error: { message: 'S3 timeout', status: 500 } },
    onDeleteDb: () => {
      dbDeletedOnStorageFail = true;
    },
  });
  await assert.rejects(
    () => deletePresentation(storageFailAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 502
  );
  assert.equal(dbDeletedOnStorageFail, false);

  // DB failure after Storage removal -> throws 500
  const dbFailAuth = createMockPresentationsAuth({
    deleteDbResult: { error: { message: 'db delete error' } },
  });
  await assert.rejects(
    () => deletePresentation(dbFailAuth, PRES_ID),
    (err: unknown) => err instanceof ApiError && err.status === 500
  );
});
