-- Vani Phase 1B: Explicit Schema & Table Privilege Grants (Migration 0004)
-- Notes:
--   - All 12 tables use uuid PKs (gen_random_uuid()), so no sequence grants are required.
--   - RLS remains enabled on all 12 tables; these grants enable table-level access
--     while RLS policies in 0002_rls_and_storage.sql enforce per-user row ownership.

-- 1. Schema usage for authenticated & service_role
GRANT USAGE ON SCHEMA public TO authenticated, service_role;

-- 2. Ensure anon and PUBLIC have no table-level privileges on any Vani table
REVOKE ALL ON TABLE
  public.profiles,
  public.presentations,
  public.presentation_slides,
  public.practice_sessions,
  public.transcripts,
  public.transcript_segments,
  public.audience_questions,
  public.presenter_answers,
  public.session_evaluations,
  public.evaluation_metrics,
  public.session_events,
  public.processing_jobs
FROM PUBLIC, anon;

-- 3. Service role: full CRUD on all 12 tables for admin diagnostics & background workers
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.presentations,
  public.presentation_slides,
  public.practice_sessions,
  public.transcripts,
  public.transcript_segments,
  public.audience_questions,
  public.presenter_answers,
  public.session_evaluations,
  public.evaluation_metrics,
  public.session_events,
  public.processing_jobs
TO service_role;

-- 4. Authenticated users: CRUD on the 11 user-owned application tables (governed by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.presentations,
  public.presentation_slides,
  public.practice_sessions,
  public.transcripts,
  public.transcript_segments,
  public.audience_questions,
  public.presenter_answers,
  public.session_evaluations,
  public.evaluation_metrics,
  public.session_events
TO authenticated;

-- 5. processing_jobs: SELECT only for authenticated users (mutations via controlled RPCs only)
REVOKE INSERT, UPDATE, DELETE ON TABLE public.processing_jobs FROM authenticated;
GRANT SELECT ON TABLE public.processing_jobs TO authenticated;
