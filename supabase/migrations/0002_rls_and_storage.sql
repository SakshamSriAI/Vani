-- Vani Phase 1B: Row Level Security (RLS) & Private Storage Policies

-- Enable RLS on all 12 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presentation_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcript_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audience_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presenter_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_jobs ENABLE ROW LEVEL SECURITY;

-- 1. profiles
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- 2. presentations
CREATE POLICY presentations_all_own ON public.presentations
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. presentation_slides (verifies parent presentation ownership)
CREATE POLICY presentation_slides_all_own ON public.presentation_slides
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = auth.uid()
    )
  );

-- 4. practice_sessions (if presentation_id provided, verifies presentation ownership)
CREATE POLICY practice_sessions_all_own ON public.practice_sessions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      presentation_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.presentations p
        WHERE p.id = presentation_id AND p.user_id = auth.uid()
      )
    )
  );

-- 5. transcripts (verifies parent session ownership)
CREATE POLICY transcripts_all_own ON public.transcripts
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

-- 6. transcript_segments (verifies parent transcript + session ownership)
CREATE POLICY transcript_segments_all_own ON public.transcript_segments
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.transcripts t
      WHERE t.id = transcript_id AND t.session_id = session_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.transcripts t
      WHERE t.id = transcript_id AND t.session_id = session_id AND t.user_id = auth.uid()
    )
  );

-- 7. audience_questions (verifies session + optional parent_question_id in same session)
CREATE POLICY audience_questions_all_own ON public.audience_questions
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
    AND (
      parent_question_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.audience_questions pq
        WHERE pq.id = parent_question_id
          AND pq.session_id = session_id
          AND pq.user_id = auth.uid()
      )
    )
  );

-- 8. presenter_answers (verifies parent question + session ownership)
CREATE POLICY presenter_answers_all_own ON public.presenter_answers
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.audience_questions q
      WHERE q.id = question_id AND q.session_id = session_id AND q.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.audience_questions q
      WHERE q.id = question_id AND q.session_id = session_id AND q.user_id = auth.uid()
    )
  );

-- 9. session_evaluations (verifies parent session ownership)
CREATE POLICY session_evaluations_all_own ON public.session_evaluations
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

-- 10. evaluation_metrics (verifies parent evaluation + session ownership)
CREATE POLICY evaluation_metrics_all_own ON public.evaluation_metrics
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.session_evaluations e
      WHERE e.id = evaluation_id AND e.session_id = session_id AND e.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.session_evaluations e
      WHERE e.id = evaluation_id AND e.session_id = session_id AND e.user_id = auth.uid()
    )
  );

-- 11. session_events (verifies parent session ownership)
CREATE POLICY session_events_all_own ON public.session_events
  FOR ALL
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.practice_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

-- 12. processing_jobs (users can read & enqueue/retry own jobs via RPCs; worker runs as service_role)
CREATE POLICY processing_jobs_select_own ON public.processing_jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY processing_jobs_insert_own ON public.processing_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY processing_jobs_update_own ON public.processing_jobs
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Private Storage Bucket: presentations (no public access, 25 MB limit, PDF/PPTX only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'presentations',
  'presentations',
  false,
  26214400,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY presentations_storage_select_own ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'presentations'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY presentations_storage_insert_own ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'presentations'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY presentations_storage_delete_own ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'presentations'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
