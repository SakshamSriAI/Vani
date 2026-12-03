-- Vani Phase 1B: Atomic RPC Functions, Auth Profile Trigger, and Restricted Worker Permissions

-- 1. Auto-create profile when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Atomic RPC: Enqueue presentation extraction (SECURITY DEFINER; verifies auth.uid() ownership)
CREATE OR REPLACE FUNCTION public.enqueue_presentation_extraction(p_presentation_id uuid)
RETURNS public.processing_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pres public.presentations;
  v_job public.processing_jobs;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_pres
  FROM public.presentations
  WHERE id = p_presentation_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_pres.status IN ('processing', 'ready') THEN
    SELECT * INTO v_job
    FROM public.processing_jobs
    WHERE presentation_id = p_presentation_id AND job_type = 'presentation_extract';
    RETURN v_job;
  END IF;

  IF v_pres.status NOT IN ('pending_upload', 'failed') THEN
    RAISE EXCEPTION 'INVALID_STATE_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.presentations
  SET status = 'processing', error_message = NULL
  WHERE id = p_presentation_id AND user_id = v_uid;

  INSERT INTO public.processing_jobs (user_id, job_type, presentation_id, status)
  VALUES (v_uid, 'presentation_extract', p_presentation_id, 'queued')
  ON CONFLICT (presentation_id) WHERE job_type = 'presentation_extract'
  DO NOTHING
  RETURNING * INTO v_job;

  IF v_job.id IS NULL THEN
    SELECT * INTO v_job
    FROM public.processing_jobs
    WHERE presentation_id = p_presentation_id AND job_type = 'presentation_extract';
  END IF;

  RETURN v_job;
END;
$$;

-- 3. Atomic RPC: Enqueue session evaluation (SECURITY DEFINER; verifies auth.uid() ownership)
CREATE OR REPLACE FUNCTION public.enqueue_session_evaluation(p_session_id uuid)
RETURNS public.processing_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.practice_sessions;
  v_job public.processing_jobs;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_session
  FROM public.practice_sessions
  WHERE id = p_session_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_session.status IN ('processing', 'completed') THEN
    SELECT * INTO v_job
    FROM public.processing_jobs
    WHERE session_id = p_session_id AND job_type = 'session_evaluate';
    RETURN v_job;
  END IF;

  IF v_session.status NOT IN ('active', 'paused') THEN
    RAISE EXCEPTION 'INVALID_STATE_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.practice_sessions
  SET status = 'processing', ended_at = COALESCE(ended_at, now())
  WHERE id = p_session_id AND user_id = v_uid;

  INSERT INTO public.session_evaluations (session_id, user_id, status)
  VALUES (p_session_id, v_uid, 'processing')
  ON CONFLICT (session_id) DO NOTHING;

  INSERT INTO public.processing_jobs (user_id, job_type, session_id, status)
  VALUES (v_uid, 'session_evaluate', p_session_id, 'queued')
  ON CONFLICT (session_id) WHERE job_type = 'session_evaluate'
  DO NOTHING
  RETURNING * INTO v_job;

  IF v_job.id IS NULL THEN
    SELECT * INTO v_job
    FROM public.processing_jobs
    WHERE session_id = p_session_id AND job_type = 'session_evaluate';
  END IF;

  RETURN v_job;
END;
$$;

-- 4. Atomic RPC: Retry a failed job in place (SECURITY DEFINER; verifies auth.uid() ownership)
CREATE OR REPLACE FUNCTION public.retry_failed_job(p_job_type text, p_target_id uuid)
RETURNS public.processing_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_job public.processing_jobs;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_job
  FROM public.processing_jobs
  WHERE user_id = v_uid
    AND job_type = p_job_type
    AND (
      (p_job_type = 'presentation_extract' AND presentation_id = p_target_id)
      OR
      (p_job_type = 'session_evaluate' AND session_id = p_target_id)
    )
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_job.status <> 'failed' THEN
    RAISE EXCEPTION 'INVALID_STATE_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  IF v_job.attempt_count >= v_job.max_attempts THEN
    RAISE EXCEPTION 'MAX_ATTEMPTS_EXCEEDED' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.processing_jobs
  SET status = 'queued', locked_at = NULL, last_error = NULL
  WHERE id = v_job.id
  RETURNING * INTO v_job;

  IF p_job_type = 'presentation_extract' THEN
    UPDATE public.presentations
    SET status = 'processing', error_message = NULL
    WHERE id = p_target_id AND user_id = v_uid;
  ELSE
    UPDATE public.practice_sessions
    SET status = 'processing'
    WHERE id = p_target_id AND user_id = v_uid;

    UPDATE public.session_evaluations
    SET status = 'processing', error_message = NULL
    WHERE session_id = p_target_id AND user_id = v_uid;
  END IF;

  RETURN v_job;
END;
$$;

-- 5. Worker RPCs (SECURITY DEFINER, restricted strictly to service_role)
CREATE OR REPLACE FUNCTION public.claim_pending_jobs(
  p_limit integer DEFAULT 3,
  p_stale_after interval DEFAULT interval '2 minutes'
)
RETURNS SETOF public.processing_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  WITH candidates AS (
    SELECT id
    FROM public.processing_jobs
    WHERE (
      status = 'queued'
      OR (status = 'running' AND locked_at < now() - p_stale_after)
    )
    AND attempt_count < max_attempts
    ORDER BY created_at ASC
    LIMIT GREATEST(1, LEAST(p_limit, 10))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.processing_jobs j
  SET
    status = 'running',
    locked_at = now(),
    attempt_count = j.attempt_count + 1
  FROM candidates c
  WHERE j.id = c.id
  RETURNING j.*;
END;
$$;

CREATE OR REPLACE FUNCTION public.prune_expired_records()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_jobs_deleted integer := 0;
  v_events_deleted integer := 0;
BEGIN
  DELETE FROM public.processing_jobs
  WHERE status = 'completed' AND updated_at < now() - interval '30 days';
  GET DIAGNOSTICS v_jobs_deleted = ROW_COUNT;

  DELETE FROM public.session_events
  WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS v_events_deleted = ROW_COUNT;

  RETURN jsonb_build_object(
    'jobs_deleted', v_jobs_deleted,
    'events_deleted', v_events_deleted
  );
END;
$$;

-- Lock down permissions on all RPCs
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.enqueue_presentation_extraction(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enqueue_presentation_extraction(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.enqueue_session_evaluation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enqueue_session_evaluation(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.retry_failed_job(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.retry_failed_job(text, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.claim_pending_jobs(integer, interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pending_jobs(integer, interval) TO service_role;

REVOKE ALL ON FUNCTION public.prune_expired_records() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_expired_records() TO service_role;
