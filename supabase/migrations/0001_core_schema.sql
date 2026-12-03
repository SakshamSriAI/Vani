-- Vani Phase 1B: Core Schema, Constraints, Composite Foreign Keys, and Indexes
-- Target: Supabase PostgreSQL 15+

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  speaking_goals text[] NOT NULL DEFAULT '{}',
  experience_level text NOT NULL DEFAULT 'beginner'
    CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_theme text NOT NULL DEFAULT 'vintage_paper'
    CHECK (preferred_theme IN ('vintage_paper', 'midnight_editorial')),
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. presentations (MVP: PDF & PPTX, max 25 MB, max 40 slides)
CREATE TABLE public.presentations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_name text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('pdf', 'pptx')),
  file_size_bytes integer NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400),
  storage_path text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending_upload'
    CHECK (status IN ('pending_upload', 'processing', 'ready', 'failed', 'expired')),
  upload_expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  slide_count integer NULL CHECK (slide_count IS NULL OR (slide_count >= 1 AND slide_count <= 40)),
  deck_summary text NULL,
  key_claims jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_message text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);

CREATE INDEX idx_presentations_user_created ON public.presentations (user_id, created_at DESC);

CREATE TRIGGER trg_presentations_updated_at
  BEFORE UPDATE ON public.presentations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. presentation_slides
CREATE TABLE public.presentation_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  presentation_id uuid NOT NULL,
  user_id uuid NOT NULL,
  slide_number integer NOT NULL CHECK (slide_number BETWEEN 1 AND 40),
  title text NULL,
  raw_text text NOT NULL DEFAULT '',
  speaker_notes text NULL,
  ai_summary text NULL,
  key_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (presentation_id, slide_number),
  FOREIGN KEY (presentation_id, user_id)
    REFERENCES public.presentations(id, user_id)
    ON DELETE CASCADE
);

-- 4. practice_sessions
CREATE TABLE public.practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  presentation_id uuid NULL,
  title text NOT NULL,
  session_mode text NOT NULL CHECK (session_mode IN ('practice', 'impromptu', 'presentation')),
  interaction_mode text NOT NULL DEFAULT 'post_qa'
    CHECK (interaction_mode IN ('live_interaction', 'post_qa', 'full_simulation')),
  persona text NOT NULL DEFAULT 'curious_audience'
    CHECK (persona IN ('strict_judge', 'curious_audience', 'investor_panel', 'academic_examiner')),
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN (
      'created', 'preparing', 'ready', 'active', 'paused',
      'processing', 'completed', 'failed', 'cancelled'
    )),
  current_slide_number integer NULL
    CHECK (current_slide_number IS NULL OR (current_slide_number BETWEEN 1 AND 40)),
  impromptu_topic text NULL,
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  started_at timestamptz NULL,
  ended_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  FOREIGN KEY (presentation_id, user_id)
    REFERENCES public.presentations(id, user_id)
    ON DELETE SET NULL (presentation_id)
);

CREATE INDEX idx_practice_sessions_user_created ON public.practice_sessions (user_id, created_at DESC);
CREATE INDEX idx_practice_sessions_user_status ON public.practice_sessions (user_id, status);

CREATE TRIGGER trg_practice_sessions_updated_at
  BEFORE UPDATE ON public.practice_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. transcripts
CREATE TABLE public.transcripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  full_text text NOT NULL DEFAULT '',
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, session_id, user_id),
  FOREIGN KEY (session_id, user_id)
    REFERENCES public.practice_sessions(id, user_id)
    ON DELETE CASCADE
);

CREATE TRIGGER trg_transcripts_updated_at
  BEFORE UPDATE ON public.transcripts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. transcript_segments
CREATE TABLE public.transcript_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transcript_id uuid NOT NULL,
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  client_event_id text NOT NULL,
  sequence_number integer NOT NULL CHECK (sequence_number >= 0),
  slide_number integer NULL CHECK (slide_number IS NULL OR (slide_number BETWEEN 1 AND 40)),
  text text NOT NULL,
  start_ms integer NOT NULL CHECK (start_ms >= 0),
  end_ms integer NOT NULL CHECK (end_ms >= start_ms),
  filler_words jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, client_event_id),
  FOREIGN KEY (transcript_id, session_id, user_id)
    REFERENCES public.transcripts(id, session_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_transcript_segments_order
  ON public.transcript_segments (session_id, sequence_number ASC, start_ms ASC);

-- 7. audience_questions
CREATE TABLE public.audience_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  parent_question_id uuid NULL,
  persona text NOT NULL
    CHECK (persona IN ('strict_judge', 'curious_audience', 'investor_panel', 'academic_examiner')),
  trigger_type text NOT NULL CHECK (trigger_type IN ('live_pause', 'post_presentation', 'follow_up')),
  slide_number integer NULL CHECK (slide_number IS NULL OR (slide_number BETWEEN 1 AND 40)),
  question_text text NOT NULL,
  rationale text NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered', 'skipped')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, session_id, user_id),
  CHECK (parent_question_id IS NULL OR parent_question_id <> id),
  FOREIGN KEY (session_id, user_id)
    REFERENCES public.practice_sessions(id, user_id)
    ON DELETE CASCADE,
  FOREIGN KEY (parent_question_id, session_id, user_id)
    REFERENCES public.audience_questions(id, session_id, user_id)
    ON DELETE SET NULL (parent_question_id)
);

CREATE INDEX idx_audience_questions_session ON public.audience_questions (session_id, created_at ASC);

-- 8. presenter_answers
CREATE TABLE public.presenter_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL UNIQUE,
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  answer_text text NOT NULL,
  duration_seconds integer NULL CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  relevance_score numeric(5,2) NULL CHECK (relevance_score IS NULL OR (relevance_score BETWEEN 0 AND 100)),
  clarity_score numeric(5,2) NULL CHECK (clarity_score IS NULL OR (clarity_score BETWEEN 0 AND 100)),
  ai_feedback text NULL,
  needs_followup boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (question_id, session_id, user_id)
    REFERENCES public.audience_questions(id, session_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_presenter_answers_session ON public.presenter_answers (session_id, created_at ASC);

-- 9. session_evaluations
CREATE TABLE public.session_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed')),
  overall_score numeric(5,2) NULL CHECK (overall_score IS NULL OR (overall_score BETWEEN 0 AND 100)),
  delivery_fluency_score numeric(5,2) NULL CHECK (delivery_fluency_score IS NULL OR (delivery_fluency_score BETWEEN 0 AND 100)),
  content_score numeric(5,2) NULL CHECK (content_score IS NULL OR (content_score BETWEEN 0 AND 100)),
  qa_score numeric(5,2) NULL CHECK (qa_score IS NULL OR (qa_score BETWEEN 0 AND 100)),
  delivery_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  improvements jsonb NOT NULL DEFAULT '[]'::jsonb,
  insufficient_speech_data boolean NOT NULL DEFAULT false,
  limitations_note text NOT NULL DEFAULT
    'Delivery Fluency reflects observable speech patterns (pace, pauses, fillers) and does not measure psychological confidence or emotion.',
  evaluation_version text NOT NULL DEFAULT 'v1.0',
  delivery_fluency_version text NOT NULL DEFAULT 'v1.0',
  model_version text NULL,
  error_message text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, session_id, user_id),
  FOREIGN KEY (session_id, user_id)
    REFERENCES public.practice_sessions(id, user_id)
    ON DELETE CASCADE
);

CREATE TRIGGER trg_session_evaluations_updated_at
  BEFORE UPDATE ON public.session_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. evaluation_metrics
CREATE TABLE public.evaluation_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id uuid NOT NULL,
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  category text NOT NULL CHECK (category IN ('delivery_fluency', 'content', 'qa')),
  metric_key text NOT NULL,
  metric_value numeric(10,3) NOT NULL,
  unit text NULL,
  measurement_kind text NOT NULL
    CHECK (measurement_kind IN ('observed', 'derived', 'ai_assessed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (evaluation_id, metric_key),
  FOREIGN KEY (evaluation_id, session_id, user_id)
    REFERENCES public.session_evaluations(id, session_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_evaluation_metrics_trend
  ON public.evaluation_metrics (user_id, metric_key, created_at DESC);

-- 11. session_events (90-day retention)
CREATE TABLE public.session_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (session_id, user_id)
    REFERENCES public.practice_sessions(id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_session_events_session ON public.session_events (session_id, created_at ASC);
CREATE INDEX idx_session_events_retention ON public.session_events (created_at);

-- 12. processing_jobs (One persistent logical job per target + job_type)
CREATE TABLE public.processing_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_type text NOT NULL CHECK (job_type IN ('presentation_extract', 'session_evaluate')),
  presentation_id uuid NULL,
  session_id uuid NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 5),
  locked_at timestamptz NULL,
  last_error text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (attempt_count <= max_attempts),
  FOREIGN KEY (presentation_id, user_id)
    REFERENCES public.presentations(id, user_id)
    ON DELETE CASCADE,
  FOREIGN KEY (session_id, user_id)
    REFERENCES public.practice_sessions(id, user_id)
    ON DELETE CASCADE,
  CHECK (
    (job_type = 'presentation_extract' AND presentation_id IS NOT NULL AND session_id IS NULL)
    OR
    (job_type = 'session_evaluate' AND session_id IS NOT NULL AND presentation_id IS NULL)
  )
);

-- Enforce exactly ONE persistent logical job per target & job_type across ALL statuses
CREATE UNIQUE INDEX uq_processing_jobs_presentation_target
  ON public.processing_jobs (presentation_id)
  WHERE job_type = 'presentation_extract';

CREATE UNIQUE INDEX uq_processing_jobs_session_target
  ON public.processing_jobs (session_id)
  WHERE job_type = 'session_evaluate';

CREATE INDEX idx_processing_jobs_poll
  ON public.processing_jobs (status, locked_at, created_at)
  WHERE status IN ('queued', 'running');

CREATE INDEX idx_processing_jobs_cleanup
  ON public.processing_jobs (status, updated_at)
  WHERE status = 'completed';

CREATE TRIGGER trg_processing_jobs_updated_at
  BEFORE UPDATE ON public.processing_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
