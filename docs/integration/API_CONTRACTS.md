# Vani — API Contracts

**Base URL:** Same-origin `/api/*` (`NEXT_PUBLIC_API_BASE_URL=""` when deployed together on Vercel).  
**Auth:** Supabase Auth SSR cookies (or `Authorization: Bearer <access_token>`).  
**Shared Types:** `src/types/domain.ts`, `src/types/api.ts`

---

## Response & Error Envelope

```ts
// Success
{ data: T, meta?: { page: number; limit: number; total: number } }

// Error
{ error: { code: ErrorCode, message: string, details?: unknown } }
```

Standard error codes: `UNAUTHORIZED` (`401`), `FORBIDDEN` (`403`), `NOT_FOUND` (`404`), `INVALID_STATE_TRANSITION` (`409`), `CONFLICT` (`409`), `FILE_TOO_LARGE` (`413`), `UNSUPPORTED_MEDIA_TYPE` (`415`), `VALIDATION_ERROR` (`422`), `RATE_LIMITED` (`429`), `UPSTREAM_AI_ERROR` (`502`), `INTERNAL_ERROR` (`500`).

---

## Endpoint Groups

### 1. Authentication, Profile & Onboarding *(Implemented in Phase 1C / 2A)*
- `POST /api/auth/register` *(rate-limited: 5/min/IP)* → Req (strict Zod): `{ email, password (8–128 chars), displayName? }` → `201 { data: { user: { id, email, emailConfirmedAt }, requiresEmailConfirmation } }`. Errors: `409 CONFLICT` (duplicate email), `422 VALIDATION_ERROR`, `429 RATE_LIMITED`. Profile is auto-created by DB trigger `on_auth_user_created`.
- `POST /api/auth/login` *(rate-limited: 10/min/IP)* → Req (strict Zod): `{ email, password }` → `200 { data: { user: { id, email, emailConfirmedAt }, requiresEmailConfirmation: false } }` + sets Supabase SSR `HttpOnly` auth cookies. Errors: `401 UNAUTHORIZED` (`"Invalid email or password."`), `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.
- `POST /api/auth/logout` *(rate-limited: 20/min/IP)* → Clears Supabase SSR auth cookies → `200 { data: { loggedOut: true } }`.
- `GET /api/auth/me` → `200 { data: { user: { id, email, emailConfirmedAt }, profile: Profile } }` (`401 UNAUTHORIZED` if unauthenticated or expired; `404 NOT_FOUND` if profile missing). Never returns passwords, access tokens, or refresh tokens.
- `GET /api/profile` *(rate-limited: 60/min/user)* → `200 { data: Profile }` (`401` if unauthenticated, `404` if missing)
- `PATCH /api/profile` *(rate-limited: 20/min/user)* → Req (strict Zod): `{ displayName?, speakingGoals? (max 10, deduplicated), experienceLevel?, preferredTheme? ('vintage_paper' | 'midnight_editorial'), onboardingCompleted? }` (at least 1 field; protected/unknown keys like `id`, `userId`, `createdAt`, `updatedAt` rejected with `422 VALIDATION_ERROR`) → `200 { data: Profile }`
- `GET /auth/callback` → Exchanges `?code=` via `exchangeCodeForSession(code)` and redirects to validated internal `?next=` (default `/dashboard`) or `/login?error=missing_code|auth_callback_failed`.

### 2. Presentations (PDF & PPTX, Max 25 MB, Max 40 Slides) *(Implemented in Phase 2D Step 3)*
- `POST /api/presentations` *(per-user rate limit: 10/min)* → Req (strict Zod): `{ fileName, fileType: 'pdf' | 'pptx', fileSizeBytes (1..26214400), title? }` → `201 { data: { presentationId, uploadUrl, storagePath, expiresAt } }`. Errors: `401 UNAUTHORIZED`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED` (with `Retry-After`), `502`.
- `GET /api/presentations` *(per-user rate limit: 60/min)* → `?page=1&limit=10 (max 50)&status=pending_upload|processing|ready|failed|expired` (unsupported query params rejected with `422`) → `200 { data: Presentation[], meta: { page, limit, total } }`.
- `POST /api/presentations/[id]/confirm` *(per-user rate limit: 15/min)* → Req: empty body or `{}` (unexpected/malformed payloads rejected with `422`) → Validates Storage object existence, exact size match, and magic-byte signature (`%PDF-` / `PK\x03\x04`), then enqueues extraction → `202 { data: { presentation, jobStatus: 'queued' | 'running' } }` (or `200` with `jobStatus: 'completed'` if already `'ready'`). Errors: `401`, `404`, `409 INVALID_STATE_TRANSITION` (expired/failed), `413`, `422`, `429`, `502`.
- `GET /api/presentations/[id]` *(per-user rate limit: 60/min)* → `200 { data: { presentation, slides } }` (`slides` ordered by `slideNumber ASC`; `404` if missing or owned by another user; `422` if invalid UUID).
- `GET /api/presentations/[id]/status` *(per-user rate limit: 120/min)* → `200 { data: { id, status, slideCount, errorMessage } }`.
- `POST /api/presentations/[id]/retry` *(per-user rate limit: 5/min)* → Req: empty body or `{}` → Retries `'failed'` extraction via `retry_failed_job` RPC → `202 { data: { presentation, jobStatus: 'queued' } }` (`409` if not `'failed'`, `429` if rate-limited or max attempts exceeded).
- `DELETE /api/presentations/[id]` *(per-user rate limit: 20/min)* → Removes private Storage object first (treating missing object as recoverable), then deletes DB row → `200 { data: { deleted: true } }` (`502` if Storage deletion fails).

> **Rate Limiting Status:** All presentation routes enforce per-user limits via the `RateLimiter` interface (`src/server/security/rate-limit.ts`), returning `429 RATE_LIMITED` with `Retry-After`. Currently backed by `InMemoryRateLimiter` (per-instance only); **production distributed rate limiting is not yet active** and requires a dedicated PostgreSQL rate-limit migration or shared store such as Upstash Redis.

### 3. Practice Sessions *(Core CRUD & Start Implemented in Phase 2C)*
- `POST /api/sessions` *(rate-limited: 15/min/user)* → Req (strict Zod): `{ title, sessionMode ('practice' | 'impromptu' | 'presentation'), interactionMode? ('live_interaction' | 'post_qa' | 'full_simulation'), persona? ('strict_judge' | 'curious_audience' | 'investor_panel' | 'academic_examiner'), presentationId? (UUID, required if sessionMode='presentation', forbidden if sessionMode='impromptu'), impromptuTopic? (forbidden if sessionMode='presentation') }` → `201 { data: PracticeSession }` (initial status assigned server-side: `'created'` or `'preparing'`).
- `GET /api/sessions` *(rate-limited: 60/min/user)* → `?page=1&limit=10 (max 50)&mode=&status=` → `200 { data: PracticeSession[], meta: { page, limit, total, totalPages } }` (deterministic newest-first ordering; excludes transcripts/evaluations).
- `GET /api/sessions/[sessionId]` *(rate-limited: 60/min/user)* → `200 { data: PracticeSession }` (`404 NOT_FOUND` if missing or owned by another user; `422` if invalid UUID).
- `POST /api/sessions/[sessionId]/start` *(rate-limited: 20/min/user)* → Atomically transitions `'created' | 'ready'` (or `'preparing'` once linked presentation is `'ready'`) → `'active'` (sets `startedAt` once; idempotent `200` if already `'active'`; `409 INVALID_STATE_TRANSITION` if presentation is not `'ready'` or session is `'paused' | 'completed' | 'failed' | 'cancelled' | 'processing'`).
- `PATCH /api/sessions/[sessionId]` *(Pending later phase)* → `{ currentSlideNumber?, durationSeconds? }`
- `POST /api/sessions/[sessionId]/complete` *(Pending Phase 6)* → Req: `{ finalDurationSeconds? }` → `202 { data: { session, evaluationStatus: 'processing' } }`

### 4. Real-Time STT & Transcripts (Zero Audio Retention)
- `POST /api/stt/token` → Req: `{ sessionId }` → `200 { data: { token, expiresAt, wsUrl } }`
- `POST /api/sessions/[sessionId]/transcript` → Req: `{ segments: [{ clientEventId, sequenceNumber, text, startMs, endMs, slideNumber? }] }` → `200 { data: { insertedCount, wordCount } }`
- `GET /api/sessions/[sessionId]/transcript` → `200 { data: { transcript, segments } }`
- `POST /api/sessions/[sessionId]/analysis` → `200 { data: DeliveryFluencySummary }`

### 5. Audience Simulation, Q&A & Impromptu
- `POST /api/impromptu/topic` → Req: `{ category?, difficulty? }` → `200 { data: { topic, framingHint, prepSeconds } }`
- `POST /api/sessions/[sessionId]/questions` → Req: `{ triggerType, currentSlideNumber?, recentTranscriptWindow? }` → `201 { data: AudienceQuestion }`
- `GET /api/sessions/[sessionId]/questions` → `200 { data: { questions, answers } }`
- `POST /api/sessions/[sessionId]/answers` → Req: `{ questionId, answerText, durationSeconds? }` → `201 { data: { answer, followUpQuestion } }`

### 6. Evaluation & Analytics
- `GET /api/sessions/[sessionId]/evaluation` → `200 { data: { status, evaluation, metrics, errorMessage } }`
- `POST /api/sessions/[sessionId]/evaluation/retry` → `202 { data: { status: 'queued' } }`
- `GET /api/analytics` → `?range=30d&mode=` → `200 { data: AnalyticsSummary }`
