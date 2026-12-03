# Vani — Frontend–Backend Handoff

**Updated:** Phase 1B Foundation

---

## Key Alignment Notes for Frontend

1. **Same-Origin API:** Leave `NEXT_PUBLIC_API_BASE_URL=""` and `NEXT_PUBLIC_WS_BASE_URL=""`. All backend endpoints are served from `/api/*`.
2. **Presentation Upload (Direct-to-Storage Sequence — Implemented in Phase 2D Step 3):**
   - Supported types: **PDF and PPTX only** (legacy `.ppt` is deferred).
   - Hard limits: **25 MB** max file size, **40 slides** max.
   - Exact sequence:
     1. Frontend calls `POST /api/presentations` with `{ fileName, fileType, fileSizeBytes, title? }`.
     2. Backend returns `201` `{ data: { presentationId, uploadUrl, storagePath, expiresAt } }`.
     3. Browser uploads the file directly to Supabase Storage via `PUT uploadUrl`.
     4. Frontend calls `POST /api/presentations/[id]/confirm` (empty body or `{}`).
     5. Backend verifies Storage object existence, byte size, and magic-byte signature, then enqueues extraction (`202` `{ presentation, jobStatus }`, or `200` if already `'ready'`).
     6. Frontend polls `GET /api/presentations/[id]/status` until `status` is `'ready'` or `'failed'`.
   - Detail, list, retry, and delete: `GET /api/presentations`, `GET /api/presentations/[id]`, `POST /api/presentations/[id]/retry`, `DELETE /api/presentations/[id]`.
3. **Zero Audio Retention:** Raw audio is streamed to Deepgram and discarded. Do not build audio-playback storage UI for historical sessions.
4. **Metric Terminology (`Delivery Fluency`):**
   - Replace any "Confidence Score" UI label with **`Delivery Fluency`** (`deliveryFluencyScore`, `0–100`).
   - Content quality is returned separately (`contentScore`, `0–100`).
   - If `insufficientSpeechData === true` (< 15s speech or < 20 words), `deliveryFluencyScore` is `null`; display an "Insufficient speech data for fluency score" notice.
5. **Shared TypeScript Types:** Import all API request/response and domain types from `@/types/api` and `@/types/domain`.
6. **Authentication Flow (Cookie-Based SSR):**
   - **How it works:** When a user registers (`POST /api/auth/register`) or logs in (`POST /api/auth/login`), the Next.js server calls Supabase Auth and automatically stores the session in secure `HttpOnly` cookies via `@supabase/ssr`. You do **not** need to store JWTs in `localStorage` or manually attach `Authorization` headers on same-origin `fetch('/api/...')` calls.
   - **Session Refresh:** `src/proxy.ts` automatically refreshes expired auth cookies on incoming page/API requests.
   - **Current User:** Call `GET /api/auth/me` to fetch `{ user, profile }`. On `401 UNAUTHORIZED`, redirect to `/login`.
   - **Logout:** Call `POST /api/auth/logout` to invalidate the session and clear cookies.
   - **Email Confirmation Note:** `POST /api/auth/register` returns `requiresEmailConfirmation: true` if Supabase email confirmation is enabled; show a "Check your email" notice instead of redirecting to `/dashboard`.
7. **Profile & Onboarding (`GET/PATCH /api/profile`):**
   - Editable fields: `displayName`, `speakingGoals` (max 10, server-deduplicated), `experienceLevel`, `preferredTheme`, `onboardingCompleted`. Unknown or protected fields (`id`, `userId`, `createdAt`, `updatedAt`) are rejected with `422 VALIDATION_ERROR`.
   - **Theme mapping note:** API/DB uses snake_case (`vintage_paper`, `midnight_editorial`) while frontend `data-theme` uses kebab-case (`vintage-paper`, `midnight-editorial`). Map between them in the frontend sync helper.
8. **Practice Sessions (`POST/GET /api/sessions`, `GET /api/sessions/[sessionId]`, `POST /api/sessions/[sessionId]/start`):**
   - `GET /api/sessions` defaults to `page=1, limit=10` (max `limit=50`) and returns `{ data: PracticeSession[], meta: { page, limit, total, totalPages } }`.
   - `GET /api/sessions/[sessionId]` returns only the `PracticeSession` object (transcripts and evaluations are fetched via their dedicated endpoints).
   - Call `POST /api/sessions/[sessionId]/start` when the user begins speaking; it is safe against double-clicks (idempotent if already `'active'`) and rejects terminal sessions with `409 INVALID_STATE_TRANSITION`.
