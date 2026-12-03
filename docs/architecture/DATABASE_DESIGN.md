# Vani — Database Design

**Engine:** Supabase PostgreSQL (15+)  
**Migrations:** `supabase/migrations/0001_core_schema.sql`, `0002_rls_and_storage.sql`, `0003_rpc_functions.sql`, `0004_table_grants.sql`

---

## 1. Tables Overview (12 Tables)

1. **`profiles`** — User profile, speaking goals, experience level, theme preference (`vintage_paper` | `midnight_editorial`), onboarding flag.
2. **`presentations`** — Uploaded PDF/PPTX metadata (`max 25 MB`, `max 40 slides`), Storage path, processing status, deck summary, key claims.
3. **`presentation_slides`** — Per-slide extracted text, speaker notes, AI summary, key points (`slide_number` `1..40`).
4. **`practice_sessions`** — Practice, Impromptu, or Presentation sessions with interaction mode (`live_interaction` | `post_qa` | `full_simulation`), persona (`strict_judge` | `curious_audience` | `investor_panel` | `academic_examiner`), and state-machine status.
5. **`transcripts`** — One per session; stores aggregated `full_text` and `word_count`.
6. **`transcript_segments`** — Ordered, idempotent finalized speech segments (`client_event_id` unique per session, `sequence_number`, `start_ms`, `end_ms`, `filler_words`). Interim transcripts are never persisted.
7. **`audience_questions`** — Persona-driven questions (`live_pause` | `post_presentation` | `follow_up`), optional `parent_question_id` (self-reference prevented via `CHECK`).
8. **`presenter_answers`** — One answer per question (`UNIQUE (question_id)`), scores, AI feedback, `needs_followup`.
9. **`session_evaluations`** — Separated `delivery_fluency_score` and `content_score`, `qa_score`, `overall_score`, `insufficient_speech_data`, `limitations_note`, `evaluation_version`, `delivery_fluency_version`, `model_version`.
10. **`evaluation_metrics`** — Normalized metrics (`delivery_fluency` | `content` | `qa`) with `measurement_kind` (`observed` | `derived` | `ai_assessed`) for SQL trend queries.
11. **`session_events`** — Structured audit/state/usage log (90-day retention).
12. **`processing_jobs`** — Durable DB-backed job queue (`presentation_extract` | `session_evaluate`) with mutually exclusive nullable `presentation_id` / `session_id` FKs and partial unique index preventing duplicate logical jobs.

---

## 2. Key Integrity Safeguards

- **Column-Specific `ON DELETE SET NULL`:**
  - `practice_sessions`: `FOREIGN KEY (presentation_id, user_id) REFERENCES presentations(id, user_id) ON DELETE SET NULL (presentation_id)`
  - `audience_questions`: `FOREIGN KEY (parent_question_id, user_id) REFERENCES audience_questions(id, user_id) ON DELETE SET NULL (parent_question_id)`
  - Preserves `user_id NOT NULL` when a referenced presentation or parent question is deleted.
- **Complete Parent-Relationship Composite FKs:**
  - `transcript_segments` → `transcripts(id, session_id, user_id)`
  - `presenter_answers` → `audience_questions(id, session_id, user_id)`
  - `evaluation_metrics` → `session_evaluations(id, session_id, user_id)`
  - `audience_questions.parent_question_id` → `audience_questions(id, session_id, user_id)`
- **Single Logical Job Per Target:**
  - Partial unique indexes on `processing_jobs` allow at most one `presentation_extract` job per `presentation_id` and at most one `session_evaluate` job per `session_id` across **all** statuses (`queued`, `running`, `completed`, `failed`). Retries update the existing `failed` row in place.
- **Explicit Table Privileges (`0004_table_grants.sql`):**
  - `anon` and `PUBLIC` have no privileges on `public` tables.
  - `service_role` has CRUD on all 12 tables for admin diagnostics and background workers.
  - `authenticated` has CRUD on the 11 user-owned tables (row access enforced by RLS) and `SELECT` only on `processing_jobs` (mutations occur exclusively via `SECURITY DEFINER` RPCs).
