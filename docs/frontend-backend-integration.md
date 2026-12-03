# Vani — Frontend–Backend Integration Contract

> **Status:** Aligned with Backend Phase 1B Foundation (`6214642`) & Authentication/Onboarding Handoff.  
> **Shared Types:** Import all domain and API DTOs from `@/types/domain` and `@/types/api`.  
> **Architecture Docs:** See also [BACKEND_ARCHITECTURE.md](file:///Users/sakshamsrivastava/Downloads/Vani/docs/architecture/BACKEND_ARCHITECTURE.md), [API_CONTRACTS.md](file:///Users/sakshamsrivastava/Downloads/Vani/docs/integration/API_CONTRACTS.md), and [SECURITY_DESIGN.md](file:///Users/sakshamsrivastava/Downloads/Vani/docs/architecture/SECURITY_DESIGN.md).

---

## 1. Backend Base URL & Environment Configuration

Vani uses a **modular monolith** in Next.js App Router (`src/app/api/*`). Frontend and backend share the same origin.

| Variable | Scope | Purpose | Status |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Public | Leave empty (`""`) for same-origin `/api/*` | Locked (`""`) |
| `NEXT_PUBLIC_WS_BASE_URL` | Public | Leave empty (`""`) — STT uses `/api/stt/token` | Locked (`""`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (browser & SSR client) | Required (`.env.local`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/publishable key (browser & SSR client) | Required (`.env.local`) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Admin client for internal background workers (`src/server/db/supabase-admin.ts`) | Required (Server `.env.local`) |
| `CRON_SECRET` | **Server-only** | `Authorization: Bearer <CRON_SECRET>` for `/api/internal/jobs/recover` (min 16 chars) | Required (Server `.env.local`) |

**Security rule:** Never prefix `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `DEEPGRAM_API_KEY`, or `GEMINI_API_KEY` with `NEXT_PUBLIC_`. `src/server/config/env.ts` enforces `typeof window === 'undefined'`.

---

## 2. Authentication & Session Handling (Supabase Auth + SSR Cookies)

Vani uses **Supabase Auth** with **cookie-based SSR sessions** via `@supabase/ssr`.

### Which operations go directly to Supabase vs. Backend API?
- **Direct via Supabase Browser Client (`createBrowserClient` from `@supabase/ssr`):**
  - **Sign up (Email/Password):** `supabase.auth.signUp({ email, password, options: { data: { display_name } } })`
    - *Implemented DB behavior:* `on_auth_user_created` trigger (`supabase/migrations/0003_rpc_functions.sql`) automatically creates a row in `public.profiles` with `id = NEW.id` and `display_name` from `raw_user_meta_data`.
  - **Log in (Email/Password):** `supabase.auth.signInWithPassword({ email, password })`
  - **Log in (Google OAuth — once configured in Supabase Dashboard):** `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '${origin}/auth/callback' } })`
  - **Log out:** `supabase.auth.signOut()` (clears auth cookies and local session)
  - **Password reset:** `supabase.auth.resetPasswordForEmail(email, { redirectTo })`
- **Handled via Next.js Server / Route Handlers:**
  - **OAuth / Email PKCE Callback (`GET /auth/callback`):** **Implemented** (`src/app/auth/callback/route.ts` + `src/server/modules/auth/callback.ts`) — exchanges `code` via `supabase.auth.exchangeCodeForSession(code)` and redirects to a validated internal `next` path (default `/dashboard`, blocking open redirects) or `/login?error=missing_code|auth_callback_failed`.
  - **Session Refresh (`src/proxy.ts`):** **Implemented** (`src/proxy.ts` + `src/server/db/supabase-proxy.ts`) — uses Next.js 16 `proxy` convention to refresh Supabase SSR auth cookies via `supabase.auth.getUser()` without querying database tables. Does not replace server-side authorization.
  - **Backend API Auth (`requireAuth()` in `src/server/security/auth.ts`):** **Implemented** — reads request cookies via `createSupabaseServerClient()`, calls `supabase.auth.getUser()`, and derives `userId = user.id` server-side (throwing `401 UNAUTHORIZED` if missing/expired). **Never send or trust a client-supplied `userId`.**

### Readiness Summary
| Auth Capability | Status | Notes |
| :--- | :--- | :--- |
| Supabase SSR server client & `requireAuth()` | **Implemented** | `src/server/db/supabase-server.ts`, `src/server/security/auth.ts` |
| Auto-profile creation trigger (`handle_new_user`) | **Implemented** | `supabase/migrations/0003_rpc_functions.sql` |
| `profiles` table & strict RLS policies | **Implemented** | `0001_core_schema.sql`, `0002_rls_and_storage.sql` |
| Auth callback (`GET /auth/callback`) | **Implemented** | `src/app/auth/callback/route.ts` |
| Session refresh proxy (`src/proxy.ts`) | **Implemented** | Next.js 16 `proxy` convention |
| `GET /api/profile` & `PATCH /api/profile` | **Implemented** | `src/app/api/profile/route.ts` |
| Email/Password Auth (Dashboard config) | **Ready (pending Dashboard config)** | Verify Email provider & redirect URLs in Supabase Dashboard |
| Google OAuth (Dashboard config) | **Pending Dashboard config** | Add Google Client ID/Secret & `/auth/callback` in Supabase Dashboard |

---

## 3. User Profile & Onboarding Schema (`public.profiles`)

Defined in `supabase/migrations/0001_core_schema.sql` and `src/types/domain.ts` (`Profile`):

| DB Column | TypeScript Field (`Profile`) | Type / Constraints | Default | Onboarding Required? |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `uuid` (FK `auth.users.id`) | From Auth | Auto-set |
| `display_name` | `displayName` | `text` | `''` | Yes (or from signup metadata) |
| `speaking_goals` | `speakingGoals` | `text[]` | `'{}'` | Yes (at least 1 goal recommended) |
| `experience_level` | `experienceLevel` | `'beginner' \| 'intermediate' \| 'advanced'` | `'beginner'` | Yes |
| `preferred_theme` | `preferredTheme` | `'vintage_paper' \| 'midnight_editorial'` | `'vintage_paper'` | Optional (syncs with UI theme) |
| `onboarding_completed` | `onboardingCompleted` | `boolean` | `false` | Set `true` on onboarding submit |
| `created_at` | `createdAt` | `timestamptz` (ISO string) | `now()` | Auto-set |
| `updated_at` | `updatedAt` | `timestamptz` (ISO string) | `now()` | Auto-updated via trigger |

### Profile & Onboarding Endpoints (Implemented — `src/app/api/profile/route.ts`)
- **`GET /api/profile`**
  - **Auth:** Required (`requireAuth()`).
  - **Response (`200 OK`):** `{ data: Profile }`
  - **Errors:** `401 UNAUTHORIZED`, `404 NOT_FOUND` (if profile row is missing), `500 INTERNAL_ERROR`.
- **`PATCH /api/profile`**
  - **Auth:** Required (`requireAuth()`).
  - **Request (`UpdateProfileRequest` in `src/types/api.ts`, strict Zod validation):**
    - At least one of `displayName`, `speakingGoals`, `experienceLevel`, `preferredTheme`, `onboardingCompleted` must be provided; unknown fields (such as `id` or `userId`) are rejected with `422 VALIDATION_ERROR`.
    ```json
    {
      "displayName": "Saksham",
      "speakingGoals": ["Keynote delivery", "Audience Q&A"],
      "experienceLevel": "intermediate",
      "preferredTheme": "vintage_paper",
      "onboardingCompleted": true
    }
    ```
  - **Response (`200 OK`):** `{ data: Profile }`
  - **Errors:** `401 UNAUTHORIZED`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.
  - **Note on theme naming:** Database/API uses snake_case (`'vintage_paper' | 'midnight_editorial'`), while frontend `data-theme` uses kebab-case (`'vintage-paper' | 'midnight-editorial'`). Map between them in the frontend profile sync helper.

---

## 4. API Request, Response & Error Conventions

Locked in `src/server/security/errors.ts` and `src/types/api.ts`:

- **Success Envelope:**
  ```ts
  { data: T, meta?: { page: number; limit: number; total: number } }
  ```
- **Error Envelope (`ApiErrorResponse`):**
  ```ts
  { error: { code: ApiErrorCode, message: string, details?: unknown } }
  ```
- **Error Codes & HTTP Statuses:**
  - `UNAUTHORIZED` (`401`) — missing/expired session; frontend should redirect to `/login` or prompt re-auth.
  - `FORBIDDEN` (`403`) — insufficient permissions.
  - `NOT_FOUND` (`404`) — resource does not exist or is not owned by `auth.uid()`.
  - `INVALID_STATE_TRANSITION` / `CONFLICT` (`409`)
  - `FILE_TOO_LARGE` (`413`) — presentation exceeds 25 MB (`26214400` bytes).
  - `UNSUPPORTED_MEDIA_TYPE` (`415`) — only `pdf` and `pptx` are supported in MVP.
  - `VALIDATION_ERROR` (`422`) — Zod validation failed (`details` contains `{ path, message }[]`).
  - `RATE_LIMITED` (`429`)
  - `UPSTREAM_AI_ERROR` (`502`)
  - `INTERNAL_ERROR` (`500`)

---

## 5. Security & RLS Considerations

1. **RLS on all 12 tables:** Every table in `public` has RLS enabled (`0002_rls_and_storage.sql`). `profiles` enforces `auth.uid() = id` for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
2. **No client-supplied `userId`:** Server routes must always read `userId` from `requireAuth()`.
3. **Private Storage (`presentations` bucket):** Path format `{user_id}/{presentation_id}/{sanitized_filename}`, restricted by Storage RLS `(storage.foldername(name))[1] = auth.uid()::text`.
4. **No secret keys in browser:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are safe for browser use.

---

## 6. Downstream Feature Contracts (Reference)

All Phase 4+ feature contracts (Presentations 3-step direct-to-storage upload, Zero-Audio-Retention STT via `/api/stt/token`, `Delivery Fluency` metrics, Audience Q&A, Impromptu topics, and Analytics) are locked in [API_CONTRACTS.md](file:///Users/sakshamsrivastava/Downloads/Vani/docs/integration/API_CONTRACTS.md) and [FRONTEND_BACKEND_HANDOFF.md](file:///Users/sakshamsrivastava/Downloads/Vani/docs/integration/FRONTEND_BACKEND_HANDOFF.md). All route handlers under `src/app/api/**` are pending implementation in upcoming backend phases.
