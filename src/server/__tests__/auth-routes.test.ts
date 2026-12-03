import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleGetMe,
  handleLogin,
  handleLogout,
  handleRegister,
  type AuthOperationClient,
  type MeAuthContext,
} from '../modules/auth/auth.service';
import type { ProfileQueryClient, ProfileRow } from '../modules/profile/profile.service';
import { ApiError } from '../security/errors';
import { resetRateLimitBuckets } from '../security/rate-limit';

const SAMPLE_PROFILE: ProfileRow = {
  id: 'user-abc',
  display_name: 'Ananya',
  speaking_goals: ['Pitching'],
  experience_level: 'beginner',
  preferred_theme: 'vintage_paper',
  onboarding_completed: false,
  created_at: '2026-12-03T12:00:00.000Z',
  updated_at: '2026-12-03T12:00:00.000Z',
};

function createMockProfileDb(row: ProfileRow | null = SAMPLE_PROFILE): ProfileQueryClient {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: row, error: null }),
        }),
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: async () => ({ data: row, error: null }),
          }),
        }),
      }),
    }),
  };
}

function createMockAuthClient(overrides?: Partial<AuthOperationClient['auth']>): AuthOperationClient {
  return {
    auth: {
      signUp: async ({ email }) => ({
        data: {
          user: {
            id: 'user-abc',
            email,
            email_confirmed_at: null,
            identities: [{ id: 'ident-1' }],
          },
          session: null,
        },
        error: null,
      }),
      signInWithPassword: async ({ email }) => ({
        data: {
          user: {
            id: 'user-abc',
            email,
            email_confirmed_at: '2026-12-03T12:00:00.000Z',
          },
          session: { access_token: 'secret-jwt', refresh_token: 'secret-refresh' },
        },
        error: null,
      }),
      signOut: async () => ({ error: null }),
      ...overrides,
    },
  };
}

// --- Registration Tests ---

test('handleRegister validates email, password, and missing fields', async () => {
  resetRateLimitBuckets();
  const mockClient = createMockAuthClient();

  const badEmail = new Request('http://localhost:3000/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email', password: 'Password123!' }),
  });
  const badEmailRes = await handleRegister(badEmail, async () => mockClient);
  assert.equal(badEmailRes.status, 422);
  assert.equal((await badEmailRes.json()).error.code, 'VALIDATION_ERROR');

  const shortPass = new Request('http://localhost:3000/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: 'user@example.com', password: '123' }),
  });
  const shortPassRes = await handleRegister(shortPass, async () => mockClient);
  assert.equal(shortPassRes.status, 422);

  const missingFields = new Request('http://localhost:3000/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const missingRes = await handleRegister(missingFields, async () => mockClient);
  assert.equal(missingRes.status, 422);
});

test('handleRegister creates user safely and handles duplicate emails', async () => {
  resetRateLimitBuckets();
  let capturedDisplayName: string | undefined;

  const client = createMockAuthClient({
    signUp: async ({ email, options }) => {
      capturedDisplayName = options?.data?.display_name;
      return {
        data: {
          user: {
            id: 'user-new',
            email,
            email_confirmed_at: null,
            identities: [{ id: 'ident-1' }],
          },
          session: null,
        },
        error: null,
      };
    },
  });

  const req = new Request('http://localhost:3000/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: 'User@Example.com',
      password: 'StrongPassword123',
      displayName: 'Ananya',
    }),
  });
  const res = await handleRegister(req, async () => client);
  assert.equal(res.status, 201);
  assert.equal(capturedDisplayName, 'Ananya');
  const body = await res.json();
  assert.equal(body.data.user.email, 'user@example.com');
  assert.equal(body.data.requiresEmailConfirmation, true);

  // Duplicate email (Supabase error)
  const dupClient = createMockAuthClient({
    signUp: async () => ({
      data: { user: null, session: null },
      error: { message: 'User already registered', status: 422 },
    }),
  });
  const dupRes = await handleRegister(
    new Request('http://localhost:3000/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'dup@example.com', password: 'StrongPassword123' }),
    }),
    async () => dupClient
  );
  assert.equal(dupRes.status, 409);
  assert.equal((await dupRes.json()).error.code, 'CONFLICT');
});

// --- Login Tests ---

test('handleLogin validates input and returns generic 401 on invalid credentials', async () => {
  resetRateLimitBuckets();
  const badClient = createMockAuthClient({
    signInWithPassword: async () => ({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials', status: 400 },
    }),
  });

  const invalidEmailRes = await handleLogin(
    new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'bad', password: 'secret' }),
    }),
    async () => badClient
  );
  assert.equal(invalidEmailRes.status, 422);

  const wrongCredsRes = await handleLogin(
    new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'someone@example.com', password: 'wrong' }),
    }),
    async () => badClient
  );
  assert.equal(wrongCredsRes.status, 401);
  const body = await wrongCredsRes.json();
  assert.equal(body.error.code, 'UNAUTHORIZED');
  assert.equal(body.error.message, 'Invalid email or password.');
});

test('handleLogin returns safe user summary without exposing tokens', async () => {
  resetRateLimitBuckets();
  const okClient = createMockAuthClient();

  const res = await handleLogin(
    new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ananya@example.com', password: 'StrongPassword123' }),
    }),
    async () => okClient
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.user.id, 'user-abc');
  assert.equal(JSON.stringify(body).includes('secret-jwt'), false);
  assert.equal(JSON.stringify(body).includes('secret-refresh'), false);
});

// --- Logout Tests ---

test('handleLogout calls signOut and returns loggedOut true', async () => {
  resetRateLimitBuckets();
  let signedOut = false;
  const client = createMockAuthClient({
    signOut: async () => {
      signedOut = true;
      return { error: null };
    },
  });

  const res = await handleLogout(
    new Request('http://localhost:3000/api/auth/logout', { method: 'POST' }),
    async () => client
  );
  assert.equal(res.status, 200);
  assert.equal(signedOut, true);
  assert.deepEqual(await res.json(), { data: { loggedOut: true } });
});

// --- /api/auth/me Tests ---

test('handleGetMe returns 401 when unauthenticated or session expired', async () => {
  const unauth = async (): Promise<MeAuthContext> => {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  };
  const res = await handleGetMe(unauth);
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error.code, 'UNAUTHORIZED');
});

test('handleGetMe returns user summary and profile without tokens or passwords', async () => {
  const res = await handleGetMe(async () => ({
    user: {
      id: 'user-abc',
      email: 'ananya@example.com',
      email_confirmed_at: '2026-12-03T12:00:00.000Z',
    },
    userId: 'user-abc',
    supabase: createMockProfileDb(),
  }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.user.id, 'user-abc');
  assert.equal(body.data.user.email, 'ananya@example.com');
  assert.equal(body.data.profile.displayName, 'Ananya');
});

// --- Rate Limiting Tests ---

test('handleLogin enforces per-IP rate limit (429 after 10 attempts)', async () => {
  resetRateLimitBuckets();
  const client = createMockAuthClient();

  for (let i = 0; i < 10; i += 1) {
    const res = await handleLogin(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.42' },
        body: JSON.stringify({ email: 'a@example.com', password: 'StrongPassword123' }),
      }),
      async () => client
    );
    assert.equal(res.status, 200);
  }

  const blocked = await handleLogin(
    new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.42' },
      body: JSON.stringify({ email: 'a@example.com', password: 'StrongPassword123' }),
    }),
    async () => client
  );
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error.code, 'RATE_LIMITED');
});
