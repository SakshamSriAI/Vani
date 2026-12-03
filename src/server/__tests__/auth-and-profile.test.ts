import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleAuthCallback,
  sanitizeRedirectPath,
  type AuthCallbackClient,
} from '../modules/auth/callback';
import {
  handleGetProfile,
  handlePatchProfile,
  type ProfileAuthContext,
  type ProfileQueryClient,
  type ProfileRow,
} from '../modules/profile/profile.service';
import { ApiError } from '../security/errors';
import { resetRateLimitBuckets } from '../security/rate-limit';

const SAMPLE_ROW: ProfileRow = {
  id: 'user-123',
  display_name: 'Saksham',
  speaking_goals: ['Keynote delivery'],
  experience_level: 'intermediate',
  preferred_theme: 'vintage_paper',
  onboarding_completed: true,
  created_at: '2026-12-03T10:00:00.000Z',
  updated_at: '2026-12-03T10:05:00.000Z',
};

function createMockProfileAuth(options: {
  userId?: string;
  selectResult?: { data: ProfileRow | null; error: { message: string } | null };
  updateResult?: { data: ProfileRow | null; error: { message: string } | null };
  onQueryEq?: (column: string, value: string) => void;
  onUpdateValues?: (values: Record<string, unknown>) => void;
}): ProfileAuthContext {
  const userId = options.userId ?? 'user-123';
  const supabase: ProfileQueryClient = {
    from: () => ({
      select: () => ({
        eq: (column, value) => {
          options.onQueryEq?.(column, value);
          return {
            maybeSingle: async () =>
              options.selectResult ?? { data: SAMPLE_ROW, error: null },
          };
        },
      }),
      update: (values) => {
        options.onUpdateValues?.(values);
        return {
          eq: (column, value) => {
            options.onQueryEq?.(column, value);
            return {
              select: () => ({
                maybeSingle: async () =>
                  options.updateResult ?? { data: SAMPLE_ROW, error: null },
              }),
            };
          },
        };
      },
    }),
  };

  return { userId, supabase };
}

// --- Auth Callback Tests ---

test('sanitizeRedirectPath allows safe relative paths and blocks open redirects', () => {
  assert.equal(sanitizeRedirectPath(null), '/dashboard');
  assert.equal(sanitizeRedirectPath('/onboarding'), '/onboarding');
  assert.equal(sanitizeRedirectPath('/practice?mode=impromptu'), '/practice?mode=impromptu');
  assert.equal(sanitizeRedirectPath('//evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('https://evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('/\\evil.com'), '/dashboard');
});

test('handleAuthCallback redirects with missing_code when code is absent', async () => {
  const req = new Request('http://localhost:3000/auth/callback');
  const res = await handleAuthCallback(req);
  assert.equal(res.status, 307);
  assert.equal(res.headers.get('location'), 'http://localhost:3000/login?error=missing_code');
});

test('handleAuthCallback redirects with auth_callback_failed when code exchange fails', async () => {
  const mockClient: AuthCallbackClient = {
    auth: {
      exchangeCodeForSession: async () => ({ error: { message: 'Invalid grant' } }),
    },
  };
  const req = new Request('http://localhost:3000/auth/callback?code=bad-code');
  const res = await handleAuthCallback(req, async () => mockClient);
  assert.equal(res.status, 307);
  assert.equal(
    res.headers.get('location'),
    'http://localhost:3000/login?error=auth_callback_failed'
  );
});

test('handleAuthCallback exchanges code and redirects safely on success', async () => {
  let exchangedCode = '';
  const mockClient: AuthCallbackClient = {
    auth: {
      exchangeCodeForSession: async (code) => {
        exchangedCode = code;
        return { error: null };
      },
    },
  };

  const req = new Request(
    'http://localhost:3000/auth/callback?code=valid-code-123&next=/onboarding'
  );
  const res = await handleAuthCallback(req, async () => mockClient);
  assert.equal(exchangedCode, 'valid-code-123');
  assert.equal(res.status, 307);
  assert.equal(res.headers.get('location'), 'http://localhost:3000/onboarding');

  // Open redirect attempt falls back to /dashboard
  const unsafeReq = new Request(
    'http://localhost:3000/auth/callback?code=valid-code-123&next=//evil.com'
  );
  const unsafeRes = await handleAuthCallback(unsafeReq, async () => mockClient);
  assert.equal(unsafeRes.status, 307);
  assert.equal(unsafeRes.headers.get('location'), 'http://localhost:3000/dashboard');
});

// --- Profile API Tests ---

test('Profile GET and PATCH return 401 when unauthenticated', async () => {
  const unauth = async (): Promise<ProfileAuthContext> => {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  };

  const getRes = await handleGetProfile(unauth);
  assert.equal(getRes.status, 401);
  const getBody = await getRes.json();
  assert.equal(getBody.error.code, 'UNAUTHORIZED');

  const patchReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ displayName: 'Test' }),
  });
  const patchRes = await handlePatchProfile(patchReq, unauth);
  assert.equal(patchRes.status, 401);
  const patchBody = await patchRes.json();
  assert.equal(patchBody.error.code, 'UNAUTHORIZED');
});

test('GET /api/profile returns authenticated user profile mapped to camelCase', async () => {
  let queriedUserId = '';
  const auth = createMockProfileAuth({
    userId: 'user-123',
    onQueryEq: (col, val) => {
      if (col === 'id') queriedUserId = val;
    },
  });

  const res = await handleGetProfile(async () => auth);
  assert.equal(res.status, 200);
  assert.equal(queriedUserId, 'user-123');
  const body = await res.json();
  assert.deepEqual(body.data, {
    id: 'user-123',
    displayName: 'Saksham',
    speakingGoals: ['Keynote delivery'],
    experienceLevel: 'intermediate',
    preferredTheme: 'vintage_paper',
    onboardingCompleted: true,
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:05:00.000Z',
  });
});

test('PATCH /api/profile updates authenticated profile and maps fields to snake_case', async () => {
  let capturedPatch: Record<string, unknown> = {};
  let queriedUserId = '';
  const updatedRow: ProfileRow = {
    ...SAMPLE_ROW,
    display_name: 'Aarav',
    preferred_theme: 'midnight_editorial',
    onboarding_completed: true,
  };

  const auth = createMockProfileAuth({
    userId: 'user-123',
    updateResult: { data: updatedRow, error: null },
    onQueryEq: (col, val) => {
      if (col === 'id') queriedUserId = val;
    },
    onUpdateValues: (values) => {
      capturedPatch = values;
    },
  });

  const req = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      displayName: 'Aarav',
      preferredTheme: 'midnight_editorial',
      onboardingCompleted: true,
    }),
  });

  const res = await handlePatchProfile(req, async () => auth);
  assert.equal(res.status, 200);
  assert.equal(queriedUserId, 'user-123');
  assert.deepEqual(capturedPatch, {
    display_name: 'Aarav',
    preferred_theme: 'midnight_editorial',
    onboarding_completed: true,
  });

  const body = await res.json();
  assert.equal(body.data.displayName, 'Aarav');
  assert.equal(body.data.preferredTheme, 'midnight_editorial');
});

test('PATCH /api/profile returns 422 on invalid input or client-supplied userId', async () => {
  const auth = createMockProfileAuth({ userId: 'user-123' });

  // Invalid enum
  const badEnumReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ experienceLevel: 'grandmaster' }),
  });
  const badEnumRes = await handlePatchProfile(badEnumReq, async () => auth);
  assert.equal(badEnumRes.status, 422);
  assert.equal((await badEnumRes.json()).error.code, 'VALIDATION_ERROR');

  // Empty payload
  const emptyReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
  const emptyRes = await handlePatchProfile(emptyReq, async () => auth);
  assert.equal(emptyRes.status, 422);

  // Attempt to supply another user's id
  const spoofReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ id: 'other-user-999', displayName: 'Hacker' }),
  });
  const spoofRes = await handlePatchProfile(spoofReq, async () => auth);
  assert.equal(spoofRes.status, 422);
  assert.equal((await spoofRes.json()).error.code, 'VALIDATION_ERROR');
});

test('GET /api/profile returns 404 when profile is missing (no duplicate creation)', async () => {
  const auth = createMockProfileAuth({
    userId: 'user-missing',
    selectResult: { data: null, error: null },
  });

  const res = await handleGetProfile(async () => auth);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('Profile GET and PATCH return standardized 500 error on database failure', async () => {
  const auth = createMockProfileAuth({
    userId: 'user-123',
    selectResult: { data: null, error: { message: 'pg connection refused' } },
    updateResult: { data: null, error: { message: 'pg write timeout' } },
  });

  const getRes = await handleGetProfile(async () => auth);
  assert.equal(getRes.status, 500);
  const getBody = await getRes.json();
  assert.equal(getBody.error.code, 'INTERNAL_ERROR');
  assert.equal(JSON.stringify(getBody).includes('pg connection'), false);

  const patchReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ displayName: 'Valid' }),
  });
  const patchRes = await handlePatchProfile(patchReq, async () => auth);
  assert.equal(patchRes.status, 500);
  const patchBody = await patchRes.json();
  assert.equal(patchBody.error.code, 'INTERNAL_ERROR');
  assert.equal(JSON.stringify(patchBody).includes('pg write'), false);
});

test('PATCH /api/profile deduplicates speakingGoals and rejects protected/invalid fields', async () => {
  resetRateLimitBuckets();
  let capturedPatch: Record<string, unknown> = {};
  const auth = createMockProfileAuth({
    userId: 'user-123',
    onUpdateValues: (values) => {
      capturedPatch = values;
    },
  });

  const dedupReq = new Request('http://localhost:3000/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ speakingGoals: ['Pitching', 'Pitching', 'Clarity'] }),
  });
  const dedupRes = await handlePatchProfile(dedupReq, async () => auth);
  assert.equal(dedupRes.status, 200);
  assert.deepEqual(capturedPatch.speaking_goals, ['Pitching', 'Clarity']);

  // Protected fields (createdAt, updatedAt, userId, role) rejected with 422
  for (const payload of [
    { createdAt: '2020-01-01T00:00:00Z' },
    { updatedAt: '2020-01-01T00:00:00Z' },
    { userId: 'other-user' },
    { role: 'admin' },
  ]) {
    const res = await handlePatchProfile(
      new Request('http://localhost:3000/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
      async () => auth
    );
    assert.equal(res.status, 422);
    assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');
  }

  // Invalid JSON body
  const badJsonRes = await handlePatchProfile(
    new Request('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: '{bad-json',
    }),
    async () => auth
  );
  assert.equal(badJsonRes.status, 422);
});

test('PATCH /api/profile enforces per-user rate limit (429 after 20 updates)', async () => {
  resetRateLimitBuckets();
  const auth = createMockProfileAuth({ userId: 'rate-user-1' });

  for (let i = 0; i < 20; i += 1) {
    const res = await handlePatchProfile(
      new Request('http://localhost:3000/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ displayName: 'Tester' }),
      }),
      async () => auth
    );
    assert.equal(res.status, 200);
  }

  const blocked = await handlePatchProfile(
    new Request('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ displayName: 'Tester' }),
    }),
    async () => auth
  );
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error.code, 'RATE_LIMITED');
});
