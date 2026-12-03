import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertValidSessionTransition,
  canTransitionSessionStatus,
} from '../modules/sessions/session-lifecycle';
import {
  handleCreateSession,
  handleGetSession,
  handleListSessions,
  handleStartSession,
  type PracticeSessionRow,
  type SessionsAuthContext,
  type SessionsQueryClient,
} from '../modules/sessions/sessions.service';
import { ApiError } from '../security/errors';
import { resetRateLimitBuckets } from '../security/rate-limit';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const PRESENTATION_ID = '22222222-2222-4222-8222-222222222222';

function makeSessionRow(overrides?: Partial<PracticeSessionRow>): PracticeSessionRow {
  return {
    id: SESSION_ID,
    user_id: 'user-a',
    presentation_id: null,
    title: 'Keynote Rehearsal',
    session_mode: 'practice',
    interaction_mode: 'post_qa',
    persona: 'curious_audience',
    status: 'created',
    current_slide_number: null,
    impromptu_topic: null,
    duration_seconds: 0,
    started_at: null,
    ended_at: null,
    created_at: '2026-12-03T12:00:00.000Z',
    updated_at: '2026-12-03T12:00:00.000Z',
    ...overrides,
  };
}

function createMockSessionsAuth(options?: {
  userId?: string;
  presentationResult?: { data: { id: string; status: string } | null; error: { message: string } | null };
  insertResult?: { data: PracticeSessionRow | null; error: { message: string } | null };
  listResult?: { data: PracticeSessionRow[] | null; count: number | null; error: { message: string } | null };
  getResult?: { data: PracticeSessionRow | null; error: { message: string } | null };
  updateResult?: { data: PracticeSessionRow | null; error: { message: string } | null };
  onEq?: (table: string, col: string, val: string) => void;
  onRange?: (start: number, end: number) => void;
  onOrders?: (col: string, ascending: boolean) => void;
  onInsert?: (values: Record<string, unknown>) => void;
  onUpdate?: (values: Record<string, unknown>) => void;
}): SessionsAuthContext {
  const userId = options?.userId ?? 'user-a';

  const supabase: SessionsQueryClient = {
    from: (table) => ({
      select: () => ({
        eq: (col, val) => {
          options?.onEq?.(table, col, val);
          if (table === 'presentations') {
            return {
              eq: (col2: string, val2: string) => {
                options?.onEq?.(table, col2, val2);
                return {
                  maybeSingle: async () =>
                    options?.presentationResult ?? {
                      data: { id: PRESENTATION_ID, status: 'ready' },
                      error: null,
                    },
                };
              },
            };
          }

          // practice_sessions select supports both list chain and single-record chain
          const chain = {
            eq: (col2: string, val2: string) => {
              options?.onEq?.(table, col2, val2);
              return chain;
            },
            order: (orderCol: string, opts: { ascending: boolean }) => {
              options?.onOrders?.(orderCol, opts.ascending);
              return chain;
            },
            range: async (start: number, end: number) => {
              options?.onRange?.(start, end);
              return (
                options?.listResult ?? {
                  data: [makeSessionRow({ user_id: userId })],
                  count: 1,
                  error: null,
                }
              );
            },
            maybeSingle: async () =>
              options?.getResult ?? {
                data: makeSessionRow({ user_id: userId }),
                error: null,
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
                data: makeSessionRow({ user_id: userId }),
                error: null,
              },
          }),
        };
      },
      update: (values) => {
        options?.onUpdate?.(values);
        return {
          eq: (c1, v1) => {
          options?.onEq?.(table, c1, v1);
          return {
            eq: (c2, v2) => {
              options?.onEq?.(table, c2, v2);
              return {
                in: () => ({
                  select: () => ({
                    maybeSingle: async () =>
                      options?.updateResult ?? {
                        data: makeSessionRow({
                          user_id: userId,
                          status: 'active',
                          started_at: '2026-12-03T12:01:00.000Z',
                        }),
                        error: null,
                      },
                  }),
                }),
              };
            },
          };
        },
      };
      },
    }),
  };

  return { userId, supabase };
}

// --- Lifecycle Transition Unit Tests ---

test('session lifecycle allows valid transitions and blocks terminal restarts', () => {
  assert.equal(canTransitionSessionStatus('created', 'active'), true);
  assert.equal(canTransitionSessionStatus('preparing', 'active'), true);
  assert.equal(canTransitionSessionStatus('completed', 'active'), false);
  assert.equal(canTransitionSessionStatus('failed', 'active'), false);
  assert.equal(canTransitionSessionStatus('cancelled', 'active'), false);
  assert.throws(
    () => assertValidSessionTransition('completed', 'active'),
    (err: unknown) => err instanceof ApiError && err.status === 409 && err.code === 'INVALID_STATE_TRANSITION'
  );
});

// --- Auth & Ownership Tests ---

test('unauthenticated requests to all session endpoints return 401', async () => {
  const unauth = async (): Promise<SessionsAuthContext> => {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  };

  const createRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test', sessionMode: 'practice' }),
    }),
    unauth
  );
  assert.equal(createRes.status, 401);

  const listRes = await handleListSessions(new Request('http://localhost:3000/api/sessions'), unauth);
  assert.equal(listRes.status, 401);

  const getRes = await handleGetSession(SESSION_ID, unauth);
  assert.equal(getRes.status, 401);

  const startRes = await handleStartSession(SESSION_ID, unauth);
  assert.equal(startRes.status, 401);
});

test('GET /api/sessions/[sessionId] returns 404 when not owned or missing', async () => {
  resetRateLimitBuckets();
  let checkedUserId = '';
  const auth = createMockSessionsAuth({
    userId: 'user-b',
    getResult: { data: null, error: null },
    onEq: (table, col, val) => {
      if (table === 'practice_sessions' && col === 'user_id') checkedUserId = val;
    },
  });

  const res = await handleGetSession(SESSION_ID, async () => auth);
  assert.equal(res.status, 404);
  assert.equal(checkedUserId, 'user-b');
  assert.equal((await res.json()).error.code, 'NOT_FOUND');

  // Malformed UUID rejected with 422
  const badIdRes = await handleGetSession('not-a-uuid', async () => auth);
  assert.equal(badIdRes.status, 422);
});

// --- Creation Tests ---

test('POST /api/sessions creates session with server-assigned initial status and validates input', async () => {
  resetRateLimitBuckets();
  let capturedInsert: Record<string, unknown> = {};
  const auth = createMockSessionsAuth({
    userId: 'user-a',
    onInsert: (vals) => {
      capturedInsert = vals;
    },
  });

  const okRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Seed Pitch',
        sessionMode: 'presentation',
        presentationId: PRESENTATION_ID,
        persona: 'investor_panel',
      }),
    }),
    async () => auth
  );
  assert.equal(okRes.status, 201);
  assert.equal(capturedInsert.user_id, 'user-a');
  assert.equal(capturedInsert.status, 'created');

  // Unknown/client-supplied status or userId rejected with 422
  const spoofRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Hack',
        sessionMode: 'practice',
        userId: 'other-user',
        status: 'completed',
      }),
    }),
    async () => auth
  );
  assert.equal(spoofRes.status, 422);

  // presentation mode without presentationId rejected with 422
  const missingPresRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ title: 'Deck Talk', sessionMode: 'presentation' }),
    }),
    async () => auth
  );
  assert.equal(missingPresRes.status, 422);
});

test('POST /api/sessions rejects unowned presentation with 404 and sanitizes DB errors', async () => {
  resetRateLimitBuckets();
  const unownedAuth = createMockSessionsAuth({
    userId: 'user-b',
    presentationResult: { data: null, error: null },
  });
  const unownedRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Stolen Deck',
        sessionMode: 'presentation',
        presentationId: PRESENTATION_ID,
      }),
    }),
    async () => unownedAuth
  );
  assert.equal(unownedRes.status, 404);

  const dbErrAuth = createMockSessionsAuth({
    insertResult: { data: null, error: { message: 'pg_internal_secret' } },
  });
  const dbErrRes = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ title: 'Talk', sessionMode: 'practice' }),
    }),
    async () => dbErrAuth
  );
  assert.equal(dbErrRes.status, 500);
  assert.equal(JSON.stringify(await dbErrRes.json()).includes('pg_internal'), false);
});

// --- Listing & Pagination Tests ---

test('GET /api/sessions enforces pagination, max limit 50, user scope, and deterministic order', async () => {
  resetRateLimitBuckets();
  let capturedRange: [number, number] = [-1, -1];
  const capturedOrders: Array<[string, boolean]> = [];
  let scopedUserId = '';

  const auth = createMockSessionsAuth({
    userId: 'user-a',
    listResult: { data: [makeSessionRow()], count: 25, error: null },
    onEq: (table, col, val) => {
      if (table === 'practice_sessions' && col === 'user_id') scopedUserId = val;
    },
    onRange: (s, e) => {
      capturedRange = [s, e];
    },
    onOrders: (col, asc) => {
      capturedOrders.push([col, asc]);
    },
  });

  const res = await handleListSessions(
    new Request('http://localhost:3000/api/sessions?page=2&limit=10'),
    async () => auth
  );
  assert.equal(res.status, 200);
  assert.equal(scopedUserId, 'user-a');
  assert.deepEqual(capturedRange, [10, 19]);
  assert.deepEqual(capturedOrders, [
    ['created_at', false],
    ['id', false],
  ]);
  const body = await res.json();
  assert.deepEqual(body.meta, { page: 2, limit: 10, total: 25, totalPages: 3 });

  // limit > 50 rejected with 422
  const tooLargeRes = await handleListSessions(
    new Request('http://localhost:3000/api/sessions?limit=51'),
    async () => auth
  );
  assert.equal(tooLargeRes.status, 422);
});

// --- Start Lifecycle & Concurrency Tests ---

test('POST /api/sessions/[sessionId]/start handles valid, repeated/concurrent, and terminal states', async () => {
  resetRateLimitBuckets();

  // Valid transition created -> active
  const validAuth = createMockSessionsAuth({ userId: 'user-a' });
  const validRes = await handleStartSession(SESSION_ID, async () => validAuth);
  assert.equal(validRes.status, 200);
  assert.equal((await validRes.json()).data.status, 'active');

  // Concurrent / repeated start: conditional update returns null, re-fetch sees active -> idempotent 200
  const alreadyActiveAuth = createMockSessionsAuth({
    userId: 'user-a',
    updateResult: { data: null, error: null },
    getResult: {
      data: makeSessionRow({ status: 'active', started_at: '2026-12-03T12:00:30.000Z' }),
      error: null,
    },
  });
  const repeatRes = await handleStartSession(SESSION_ID, async () => alreadyActiveAuth);
  assert.equal(repeatRes.status, 200);
  assert.equal((await repeatRes.json()).data.startedAt, '2026-12-03T12:00:30.000Z');

  // Completed or failed session cannot be restarted (409)
  for (const terminal of ['completed', 'failed', 'cancelled', 'processing'] as const) {
    const termAuth = createMockSessionsAuth({
      userId: 'user-a',
      updateResult: { data: null, error: null },
      getResult: { data: makeSessionRow({ status: terminal }), error: null },
    });
    const termRes = await handleStartSession(SESSION_ID, async () => termAuth);
    assert.equal(termRes.status, 409);
    assert.equal((await termRes.json()).error.code, 'INVALID_STATE_TRANSITION');
  }
});

// --- Rate Limit Tests ---

test('session creation and start endpoints enforce per-user rate limits', async () => {
  resetRateLimitBuckets();
  const auth = createMockSessionsAuth({ userId: 'rate-user' });

  for (let i = 0; i < 15; i += 1) {
    const r = await handleCreateSession(
      new Request('http://localhost:3000/api/sessions', {
        method: 'POST',
        body: JSON.stringify({ title: `S${i}`, sessionMode: 'practice' }),
      }),
      async () => auth
    );
    assert.equal(r.status, 201);
  }
  const createBlocked = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ title: 'S16', sessionMode: 'practice' }),
    }),
    async () => auth
  );
  assert.equal(createBlocked.status, 429);

  for (let i = 0; i < 20; i += 1) {
    const r = await handleStartSession(SESSION_ID, async () => auth);
    assert.equal(r.status, 200);
  }
  const startBlocked = await handleStartSession(SESSION_ID, async () => auth);
  assert.equal(startBlocked.status, 429);
});

// --- Phase 2C.1 Hardening Tests ---

test('POST /api/sessions enforces mode cross-validation and allows valid impromptu/presentation', async () => {
  resetRateLimitBuckets();
  const auth = createMockSessionsAuth({ userId: 'user-a' });

  // Presentation mode with impromptuTopic -> 422
  const presWithTopic = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Deck',
        sessionMode: 'presentation',
        presentationId: PRESENTATION_ID,
        impromptuTopic: 'Should not be here',
      }),
    }),
    async () => auth
  );
  assert.equal(presWithTopic.status, 422);
  assert.equal((await presWithTopic.json()).error.code, 'VALIDATION_ERROR');

  // Impromptu mode with presentationId -> 422
  const impWithPres = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Impromptu',
        sessionMode: 'impromptu',
        presentationId: PRESENTATION_ID,
        impromptuTopic: 'AI Ethics',
      }),
    }),
    async () => auth
  );
  assert.equal(impWithPres.status, 422);
  assert.equal((await impWithPres.json()).error.code, 'VALIDATION_ERROR');

  // Valid impromptu session creation
  const validImp = await handleCreateSession(
    new Request('http://localhost:3000/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Impromptu Practice',
        sessionMode: 'impromptu',
        impromptuTopic: 'Why clarity beats speed',
      }),
    }),
    async () => auth
  );
  assert.equal(validImp.status, 201);
});

test('POST /api/sessions/[sessionId]/start rejects paused and unready presentations without updating', async () => {
  resetRateLimitBuckets();

  // 1. Paused session -> 409, no update executed
  let pausedUpdateCalled = false;
  const pausedAuth = createMockSessionsAuth({
    userId: 'user-a',
    getResult: { data: makeSessionRow({ status: 'paused' }), error: null },
    onUpdate: () => {
      pausedUpdateCalled = true;
    },
  });
  const pausedRes = await handleStartSession(SESSION_ID, async () => pausedAuth);
  assert.equal(pausedRes.status, 409);
  assert.equal((await pausedRes.json()).error.code, 'INVALID_STATE_TRANSITION');
  assert.equal(pausedUpdateCalled, false);

  // 2. Pending upload or processing presentation -> 409, no update executed
  for (const presStatus of ['pending_upload', 'processing'] as const) {
    let updateCalled = false;
    const unreadyAuth = createMockSessionsAuth({
      userId: 'user-a',
      getResult: {
        data: makeSessionRow({ status: 'preparing', presentation_id: PRESENTATION_ID }),
        error: null,
      },
      presentationResult: { data: { id: PRESENTATION_ID, status: presStatus }, error: null },
      onUpdate: () => {
        updateCalled = true;
      },
    });
    const res = await handleStartSession(SESSION_ID, async () => unreadyAuth);
    assert.equal(res.status, 409);
    assert.equal((await res.json()).error.code, 'INVALID_STATE_TRANSITION');
    assert.equal(updateCalled, false);
  }

  // 3. Ready presentation -> preparing session transitions to active
  const readyAuth = createMockSessionsAuth({
    userId: 'user-a',
    getResult: {
      data: makeSessionRow({ status: 'preparing', presentation_id: PRESENTATION_ID }),
      error: null,
    },
    presentationResult: { data: { id: PRESENTATION_ID, status: 'ready' }, error: null },
    updateResult: {
      data: makeSessionRow({
        status: 'active',
        presentation_id: PRESENTATION_ID,
        started_at: '2026-12-03T12:05:00.000Z',
      }),
      error: null,
    },
  });
  const readyRes = await handleStartSession(SESSION_ID, async () => readyAuth);
  assert.equal(readyRes.status, 200);
  assert.equal((await readyRes.json()).data.status, 'active');
});
