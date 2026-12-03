# Vani — Backend Architecture

**Status:** Phase 2D Step 3 (Auth, Profile, Sessions, and Presentation APIs Implemented; Extraction Worker Pending)  
**Pattern:** Modular Monolith inside Next.js `16.5.0` App Router (`src/proxy.ts`, `src/app/auth/callback/route.ts`, `src/app/api/*`, `src/server/*`, `src/types/*`)

---

## 1. Core Architectural Decisions (Locked)

1. **Runtime & Framework:** Next.js App Router Route Handlers (`src/app/api/**`) written in TypeScript, deployed on Vercel. No Redis, Python, FastAPI, or separate microservice infrastructure in MVP.
2. **Database & Auth:** Supabase PostgreSQL with Row Level Security (RLS) + Supabase Auth (cookie-based SSR sessions).
3. **Presentation Support:** MVP supports **PDF** and **PPTX** up to **40 slides** and **25 MB** (`26214400` bytes). Legacy `.ppt` conversion is deferred to a future phase.
4. **Storage:** Private Supabase Storage bucket (`presentations`) using direct-to-storage signed upload URLs.
5. **Audio Retention:** **Zero raw audio retention.** Audio streams directly from the browser to Deepgram via short-lived scoped credentials; only finalized transcripts, timestamps, and derived metrics are persisted.
6. **Delivery Evaluation:** Uses **`Delivery Fluency`** (`delivery_fluency_v1.0`), computed deterministically from observable speech signals (WPM, filler frequency, pause patterns, speaking consistency, speech duration). Never claims to measure psychological confidence or emotions.
7. **AI Reasoning:** Google Gemini API (server-side only) for presentation summarization/claim extraction, audience persona simulation, contextual Q&A, and content evaluation.

---

## 2. Layer Boundaries

- **`src/app/api/**` (Thin HTTP Layer):** Validates inputs with Zod, authenticates via `requireAuth()`, enforces rate limits, delegates to `src/server/modules/*`, and returns `{ data, meta? }` or `{ error: { code, message, details? } }`.
- **`src/server/modules/**` (Domain Services):** Business logic for sessions, presentations, speech analysis, audience simulation, evaluation, and analytics.
- **`src/server/db/**` (Persistence Layer):** Cookie-aware user-scoped Supabase client (`supabase-server.ts`) and restricted service-role client (`supabase-admin.ts`, used strictly inside internal cron/recovery paths).
- **`src/server/integrations/**` (Provider Adapters):** Isolated wrappers for Deepgram, Gemini, and PDF/PPTX parsers.
- **`src/server/security/**` (Security Layer):** `requireAuth()`, `RateLimiter` interface (currently `InMemoryRateLimiter` for dev/tests; distributed PostgreSQL or Redis backend required for production multi-instance rate limiting), prompt-injection framing, and safe error formatting.
- **`src/types/**` (Shared Contracts):** Domain models (`domain.ts`) and API DTOs (`api.ts`) imported by both frontend and backend.

---

## 3. Asynchronous Processing

- Immediate execution attempts use Next.js `after()` inside `POST /api/presentations/[id]/confirm` and `POST /api/sessions/[id]/complete` (`202 Accepted`).
- Durable fallback & recovery use a Vercel Cron worker (`GET /api/internal/jobs/recover`, authenticated via `CRON_SECRET`) backed by `processing_jobs` in PostgreSQL with `FOR UPDATE SKIP LOCKED` atomic claiming, max 3–5 attempts, and 30-day retention for completed jobs.
- Because Vercel Hobby plans limit Cron frequency, status/retry endpoints also support on-demand recovery for stale `'running'` jobs (`locked_at < now() - 2 minutes`) when `attempt_count < max_attempts`.
