-- Vani Phase 1B Verification Script (Run inside a rolled-back transaction in Supabase SQL Editor)
-- Tests: Composite FKs, column-specific ON DELETE SET NULL, single logical job, cross-user RLS, RPC permissions.

BEGIN;

-- Create two test auth users
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'usera@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'userb@example.com')
ON CONFLICT (id) DO NOTHING;

-- Verify profiles auto-created by trigger
DO $$
BEGIN
  IF (SELECT count(*) FROM public.profiles WHERE id IN (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222'
  )) <> 2 THEN
    RAISE EXCEPTION 'Profile trigger failed';
  END IF;
END $$;

-- Insert User A presentation & session
INSERT INTO public.presentations (id, user_id, title, file_name, file_type, file_size_bytes, storage_path, status)
VALUES (
  'aaaa1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'Pitch Deck', 'deck.pdf', 'pdf', 1024, '11111111-1111-1111-1111-111111111111/aaaa/deck.pdf', 'ready'
);

INSERT INTO public.practice_sessions (id, user_id, presentation_id, title, session_mode, status)
VALUES (
  'bbbb1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'aaaa1111-1111-1111-1111-111111111111',
  'Practice 1', 'presentation', 'active'
);

-- Test 1: Column-specific ON DELETE SET NULL (presentation_id) preserves user_id
DELETE FROM public.presentations WHERE id = 'aaaa1111-1111-1111-1111-111111111111';
DO $$
DECLARE
  v_pres uuid;
  v_uid uuid;
BEGIN
  SELECT presentation_id, user_id INTO v_pres, v_uid
  FROM public.practice_sessions WHERE id = 'bbbb1111-1111-1111-1111-111111111111';
  IF v_pres IS NOT NULL OR v_uid <> '11111111-1111-1111-1111-111111111111' THEN
    RAISE EXCEPTION 'Column-specific ON DELETE SET NULL failed';
  END IF;
END $$;

-- Test 2: Single logical job enforcement (even when failed)
INSERT INTO public.processing_jobs (user_id, job_type, session_id, status)
VALUES ('11111111-1111-1111-1111-111111111111', 'session_evaluate', 'bbbb1111-1111-1111-1111-111111111111', 'failed');

DO $$
BEGIN
  INSERT INTO public.processing_jobs (user_id, job_type, session_id, status)
  VALUES ('11111111-1111-1111-1111-111111111111', 'session_evaluate', 'bbbb1111-1111-1111-1111-111111111111', 'queued');
  RAISE EXCEPTION 'Duplicate logical job should have been blocked';
EXCEPTION WHEN unique_violation THEN
  NULL; -- Expected
END $$;

-- Test 3: Parent question must belong to same session & user
INSERT INTO public.practice_sessions (id, user_id, title, session_mode, status)
VALUES (
  'cccc1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'Practice 2', 'practice', 'active'
);

INSERT INTO public.audience_questions (id, session_id, user_id, persona, trigger_type, question_text)
VALUES (
  'dddd1111-1111-1111-1111-111111111111',
  'bbbb1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'strict_judge', 'post_presentation', 'Why this metric?'
);

DO $$
BEGIN
  INSERT INTO public.audience_questions (session_id, user_id, parent_question_id, persona, trigger_type, question_text)
  VALUES (
    'cccc1111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'dddd1111-1111-1111-1111-111111111111',
    'strict_judge', 'follow_up', 'Cross-session parent should fail'
  );
  RAISE EXCEPTION 'Cross-session parent question should have been blocked';
EXCEPTION WHEN foreign_key_violation THEN
  NULL; -- Expected
END $$;

-- Test 4: evaluation_metrics.measurement_kind check constraint
INSERT INTO public.session_evaluations (id, session_id, user_id, status)
VALUES (
  'eeee1111-1111-1111-1111-111111111111',
  'cccc1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'completed'
);

INSERT INTO public.evaluation_metrics (evaluation_id, session_id, user_id, category, metric_key, metric_value, measurement_kind)
VALUES (
  'eeee1111-1111-1111-1111-111111111111',
  'cccc1111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'delivery_fluency', 'speaking_wpm', 142.5, 'observed'
);

DO $$
BEGIN
  INSERT INTO public.evaluation_metrics (evaluation_id, session_id, user_id, category, metric_key, metric_value, measurement_kind)
  VALUES (
    'eeee1111-1111-1111-1111-111111111111',
    'cccc1111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'delivery_fluency', 'bad_metric', 50, 'subjective_guess'
  );
  RAISE EXCEPTION 'Invalid measurement_kind should have been blocked';
EXCEPTION WHEN check_violation THEN
  NULL; -- Expected
END $$;

-- Test 5: RPC permission restrictions (worker functions denied to anon & authenticated)
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.claim_pending_jobs(integer, interval)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.claim_pending_jobs(integer, interval)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.prune_expired_records()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.prune_expired_records()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Worker RPCs must not be executable by anon or authenticated';
  END IF;
END $$;

-- Test 6: Cross-user RLS denial & retry_failed_job under authenticated role
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

DO $$
BEGIN
  IF (SELECT count(*) FROM public.practice_sessions) <> 0 THEN
    RAISE EXCEPTION 'User B should not see User A sessions';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
DO $$
DECLARE
  v_job public.processing_jobs;
BEGIN
  SELECT * INTO v_job FROM public.retry_failed_job('session_evaluate', 'bbbb1111-1111-1111-1111-111111111111');
  IF v_job.status <> 'queued' THEN
    RAISE EXCEPTION 'retry_failed_job did not reset failed job to queued';
  END IF;
END $$;

RESET ROLE;
ROLLBACK;
