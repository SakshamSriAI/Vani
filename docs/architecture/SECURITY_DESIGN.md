# Vani — Security Design

## 1. Authentication & Authorization
- All `/api/*` user endpoints require a valid Supabase Auth session verified via `requireAuth()` (`supabase.auth.getUser()`).
- `userId` is always derived from the verified session—never trusted from request bodies or query parameters.

## 2. Database & Storage Isolation
- **RLS Enabled** on all 12 tables. Child tables verify both `auth.uid() = user_id` and parent ownership via `EXISTS (...)`, reinforced by composite foreign keys.
- **Private Storage Bucket (`presentations`):** Path `{user_id}/{presentation_id}/{sanitized_filename}` with Storage RLS requiring `(storage.foldername(name))[1] = auth.uid()::text`.
- **Service-Role Key (`SUPABASE_SERVICE_ROLE_KEY`):** Server-only (`src/server/config/env.ts`), never prefixed with `NEXT_PUBLIC_`, and used strictly in `supabase-admin.ts` for `CRON_SECRET`-authenticated background recovery.
- **RPC Security:** `SECURITY DEFINER` functions set `SET search_path = public, pg_temp`, validate `auth.uid()` (for user RPCs) or are revoked from `PUBLIC`/`anon`/`authenticated` and granted only to `service_role` (for worker RPCs).

## 3. File Upload & AI Prompt-Injection Defense
- Direct-to-Storage upload is verified post-upload for existence, size (`<= 25 MB`), magic bytes (`%PDF-` or `PK\x03\x04`), and PPTX XML structure (`[Content_Types].xml`, `ppt/presentation.xml`, `ppt/slides/slide*.xml`, `<= 40` slides).
- Uploaded presentation text is wrapped in `<untrusted_slide_content>` delimiters and never treated as system instructions.
- `GEMINI_API_KEY`, `DEEPGRAM_API_KEY`, and `CRON_SECRET` are strictly server-only.
