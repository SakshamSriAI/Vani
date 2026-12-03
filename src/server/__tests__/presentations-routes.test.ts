import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleConfirmPresentationUpload,
  handleCreatePresentationUpload,
  handleDeletePresentation,
  handleGetPresentationDetail,
  handleGetPresentationStatus,
  handleListPresentations,
  handleRetryPresentationExtraction,
  type PresentationHandlerDeps,
} from '../modules/presentations/presentations.handlers';
import {
  confirmPresentationUpload,
  createPresentationUploadUrl,
  deletePresentation,
  getPresentationDetail,
  getPresentationStatus,
  listPresentations,
  retryPresentationExtraction,
  type PresentationsAuthContext,
  type PresentationsSupabaseClient,
} from '../modules/presentations/presentations.service';
import { ApiError } from '../security/errors';
import { defaultInMemoryRateLimiter } from '../security/rate-limit';
import type { Presentation } from '../../types/domain';

const PRES_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = 'user-route-1';

const SAMPLE_PRESENTATION: Presentation = {
  id: PRES_ID,
  userId: USER_ID,
  title: 'Pitch',
  fileName: 'pitch.pdf',
  fileType: 'pdf',
  fileSizeBytes: 1024,
  storagePath: `${USER_ID}/${PRES_ID}/pitch.pdf`,
  status: 'processing',
  uploadExpiresAt: '2026-12-03T12:15:00.000Z',
  slideCount: null,
  deckSummary: null,
  keyClaims: [],
  errorMessage: null,
  createdAt: '2026-12-03T12:00:00.000Z',
  updatedAt: '2026-12-03T12:00:00.000Z',
};

function makeAuth(userId = USER_ID): PresentationsAuthContext {
  return {
    userId,
    supabase: {} as PresentationsSupabaseClient,
  };
}

function makeService(
  overrides?: Partial<NonNullable<PresentationHandlerDeps['service']>>
): NonNullable<PresentationHandlerDeps['service']> {
  return {
    createPresentationUploadUrl,
    listPresentations,
    confirmPresentationUpload,
    getPresentationDetail,
    getPresentationStatus,
    retryPresentationExtraction,
    deletePresentation,
    ...overrides,
  };
}

// --- Unauthenticated Requests ---

test('all presentation route handlers return 401 when unauthenticated', async () => {
  defaultInMemoryRateLimiter.reset();
  const unauth = async (): Promise<PresentationsAuthContext> => {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  };

  assert.equal(
    (
      await handleCreatePresentationUpload(
        new Request('http://localhost/api/presentations/upload-url', {
          method: 'POST',
          body: JSON.stringify({ fileName: 'a.pdf', fileType: 'pdf', fileSizeBytes: 100 }),
        }),
        { authenticate: unauth }
      )
    ).status,
    401
  );
  assert.equal(
    (await handleListPresentations(new Request('http://localhost/api/presentations'), { authenticate: unauth })).status,
    401
  );
  assert.equal((await handleGetPresentationDetail(PRES_ID, { authenticate: unauth })).status, 401);
  assert.equal((await handleDeletePresentation(PRES_ID, { authenticate: unauth })).status, 401);
  assert.equal(
    (
      await handleConfirmPresentationUpload(
        PRES_ID,
        { authenticate: unauth },
        new Request(`http://localhost/api/presentations/${PRES_ID}/confirm-upload`, { method: 'POST' })
      )
    ).status,
    401
  );
  assert.equal((await handleGetPresentationStatus(PRES_ID, { authenticate: unauth })).status, 401);
  assert.equal(
    (
      await handleRetryPresentationExtraction(
        PRES_ID,
        { authenticate: unauth },
        new Request(`http://localhost/api/presentations/${PRES_ID}/retry`, { method: 'POST' })
      )
    ).status,
    401
  );
});

// --- Upload URL Route ---

test('POST /api/presentations/upload-url handles success, validation errors, and passes auth context', async () => {
  defaultInMemoryRateLimiter.reset();
  let passedUserId = '';

  const okRes = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: 'deck.pdf', fileType: 'pdf', fileSizeBytes: 2048 }),
    }),
    {
      authenticate: async () => makeAuth('verified-user-99'),
      service: makeService({
        createPresentationUploadUrl: async (auth) => {
          passedUserId = auth.userId;
          return {
            presentationId: PRES_ID,
            uploadUrl: 'https://storage.example/signed',
            storagePath: `${auth.userId}/${PRES_ID}/deck.pdf`,
            expiresAt: '2026-12-03T12:15:00.000Z',
          };
        },
      }),
    }
  );
  assert.equal(okRes.status, 201);
  assert.equal(passedUserId, 'verified-user-99');

  // Invalid JSON -> 422
  const badJson = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: '{bad-json',
    }),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(badJson.status, 422);

  // Missing required fields / unknown fields -> 422
  const missingFields = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: 'deck.pdf' }),
    }),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(missingFields.status, 422);

  const unknownFields = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({
        fileName: 'deck.pdf',
        fileType: 'pdf',
        fileSizeBytes: 1024,
        storagePath: 'evil/path',
        userId: 'other',
      }),
    }),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(unknownFields.status, 422);

  // Unsupported file type -> 415
  const unsupported = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: 'old.ppt', fileType: 'ppt', fileSizeBytes: 1024 }),
    }),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(unsupported.status, 415);

  // Oversized file -> 413
  const oversized = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: 'big.pdf', fileType: 'pdf', fileSizeBytes: 30_000_000 }),
    }),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(oversized.status, 413);
});

// --- List, Detail, Status, Delete, Confirm, Retry ---

test('GET /api/presentations lists records and rejects invalid query params', async () => {
  defaultInMemoryRateLimiter.reset();
  const okRes = await handleListPresentations(
    new Request('http://localhost/api/presentations?page=1&limit=10&status=ready'),
    {
      authenticate: async () => makeAuth(),
      service: makeService({
        listPresentations: async () => ({
          presentations: [SAMPLE_PRESENTATION],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
      }),
    }
  );
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.data.length, 1);
  assert.equal(body.meta.total, 1);

  const badLimit = await handleListPresentations(
    new Request('http://localhost/api/presentations?limit=100'),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(badLimit.status, 422);

  const badStatus = await handleListPresentations(
    new Request('http://localhost/api/presentations?status=hacked'),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(badStatus.status, 422);

  const badParam = await handleListPresentations(
    new Request('http://localhost/api/presentations?userId=other'),
    { authenticate: async () => makeAuth() }
  );
  assert.equal(badParam.status, 422);
});

test('GET/DELETE /api/presentations/[presentationId] validate UUID, handle 404, and sanitize errors', async () => {
  defaultInMemoryRateLimiter.reset();

  assert.equal(
    (await handleGetPresentationDetail('not-a-uuid', { authenticate: async () => makeAuth() })).status,
    422
  );

  const notFound = await handleGetPresentationDetail(PRES_ID, {
    authenticate: async () => makeAuth(),
    service: makeService({
      getPresentationDetail: async () => {
        throw new ApiError(404, 'NOT_FOUND', 'Presentation not found.');
      },
    }),
  });
  assert.equal(notFound.status, 404);

  const okDetail = await handleGetPresentationDetail(PRES_ID, {
    authenticate: async () => makeAuth(),
    service: makeService({
      getPresentationDetail: async () => ({ presentation: SAMPLE_PRESENTATION, slides: [] }),
    }),
  });
  assert.equal(okDetail.status, 200);

  const okDelete = await handleDeletePresentation(PRES_ID, {
    authenticate: async () => makeAuth(),
    service: makeService({
      deletePresentation: async () => ({ deleted: true }),
    }),
  });
  assert.equal(okDelete.status, 200);
  assert.deepEqual(await okDelete.json(), { data: { deleted: true } });

  // Unexpected internal error sanitized
  const sanitizedErr = await handleDeletePresentation(PRES_ID, {
    authenticate: async () => makeAuth(),
    service: makeService({
      deletePresentation: async () => {
        throw new Error('raw postgres secret');
      },
    }),
  });
  assert.equal(sanitizedErr.status, 500);
  assert.equal(JSON.stringify(await sanitizedErr.json()).includes('raw postgres'), false);
});

test('confirm-upload, status, and retry routes handle success, conflicts, and unexpected bodies', async () => {
  defaultInMemoryRateLimiter.reset();

  // Confirm -> 202 when processing
  const confirmOk = await handleConfirmPresentationUpload(
    PRES_ID,
    {
      authenticate: async () => makeAuth(),
      service: makeService({
        confirmPresentationUpload: async () => ({
          presentation: SAMPLE_PRESENTATION,
          jobStatus: 'queued',
        }),
      }),
    },
    new Request(`http://localhost/api/presentations/${PRES_ID}/confirm-upload`, { method: 'POST' })
  );
  assert.equal(confirmOk.status, 202);

  // Confirm rejects unexpected payload fields -> 422
  const confirmSpoof = await handleConfirmPresentationUpload(
    PRES_ID,
    { authenticate: async () => makeAuth() },
    new Request(`http://localhost/api/presentations/${PRES_ID}/confirm-upload`, {
      method: 'POST',
      body: JSON.stringify({ storagePath: 'evil/path', fileSizeBytes: 1 }),
    })
  );
  assert.equal(confirmSpoof.status, 422);

  // Confirm rejects malformed JSON -> 422
  const confirmBadJson = await handleConfirmPresentationUpload(
    PRES_ID,
    { authenticate: async () => makeAuth() },
    new Request(`http://localhost/api/presentations/${PRES_ID}/confirm-upload`, {
      method: 'POST',
      body: '{bad-json',
    })
  );
  assert.equal(confirmBadJson.status, 422);

  // Confirm conflict -> 409
  const confirmConflict = await handleConfirmPresentationUpload(
    PRES_ID,
    {
      authenticate: async () => makeAuth(),
      service: makeService({
        confirmPresentationUpload: async () => {
          throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Expired');
        },
      }),
    },
    new Request(`http://localhost/api/presentations/${PRES_ID}/confirm-upload`, { method: 'POST' })
  );
  assert.equal(confirmConflict.status, 409);

  // Status -> 200
  const statusRes = await handleGetPresentationStatus(PRES_ID, {
    authenticate: async () => makeAuth(),
    service: makeService({
      getPresentationStatus: async () => ({
        id: PRES_ID,
        status: 'processing',
        slideCount: null,
        errorMessage: null,
      }),
    }),
  });
  assert.equal(statusRes.status, 200);

  // Retry -> 202 and conflict -> 409
  const retryOk = await handleRetryPresentationExtraction(
    PRES_ID,
    {
      authenticate: async () => makeAuth(),
      service: makeService({
        retryPresentationExtraction: async () => ({
          presentation: SAMPLE_PRESENTATION,
          jobStatus: 'queued',
        }),
      }),
    },
    new Request(`http://localhost/api/presentations/${PRES_ID}/retry`, { method: 'POST' })
  );
  assert.equal(retryOk.status, 202);

  const retryConflict = await handleRetryPresentationExtraction(
    PRES_ID,
    {
      authenticate: async () => makeAuth(),
      service: makeService({
        retryPresentationExtraction: async () => {
          throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Not failed');
        },
      }),
    },
    new Request(`http://localhost/api/presentations/${PRES_ID}/retry`, { method: 'POST' })
  );
  assert.equal(retryConflict.status, 409);
});

// --- Rate Limit Tests ---

test('presentation routes enforce per-user rate limits across categories', async () => {
  defaultInMemoryRateLimiter.reset();
  const auth = async () => makeAuth('rate-pres-user');

  // upload-url: 10/min
  for (let i = 0; i < 10; i += 1) {
    const r = await handleCreatePresentationUpload(
      new Request('http://localhost/api/presentations/upload-url', {
        method: 'POST',
        body: JSON.stringify({ fileName: 'd.pdf', fileType: 'pdf', fileSizeBytes: 100 }),
      }),
      {
        authenticate: auth,
        service: makeService({
          createPresentationUploadUrl: async () => ({
            presentationId: PRES_ID,
            uploadUrl: 'https://storage.example/u',
            storagePath: 'p',
            expiresAt: '2026-12-03T12:15:00.000Z',
          }),
        }),
      }
    );
    assert.equal(r.status, 201);
  }
  const uploadBlocked = await handleCreatePresentationUpload(
    new Request('http://localhost/api/presentations/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: 'd.pdf', fileType: 'pdf', fileSizeBytes: 100 }),
    }),
    { authenticate: auth }
  );
  assert.equal(uploadBlocked.status, 429);

  // retry: 5/min
  for (let i = 0; i < 5; i += 1) {
    const r = await handleRetryPresentationExtraction(
      PRES_ID,
      {
        authenticate: auth,
        service: makeService({
          retryPresentationExtraction: async () => ({
            presentation: SAMPLE_PRESENTATION,
            jobStatus: 'queued',
          }),
        }),
      },
      new Request(`http://localhost/api/presentations/${PRES_ID}/retry`, { method: 'POST' })
    );
    assert.equal(r.status, 202);
  }
  const retryBlocked = await handleRetryPresentationExtraction(
    PRES_ID,
    { authenticate: auth },
    new Request(`http://localhost/api/presentations/${PRES_ID}/retry`, { method: 'POST' })
  );
  assert.equal(retryBlocked.status, 429);
});
