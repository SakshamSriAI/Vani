# Vani — API Contracts

**Base URL:** Same-origin `/api/*` (`NEXT_PUBLIC_API_BASE_URL=""` when deployed together on Vercel).  
**Auth:** Supabase Auth SSR cookies (or `Authorization: Bearer <access_token>`).  
**Shared Types:** `src/types/domain.ts`, `src/types/api.ts`

---

## Response & Error Envelope

```ts
// Success
{ data: T, meta?: { page: number; limit: number; total: number } }

// Error
{ error: { code: ErrorCode, message: string, details?: unknown } }
```

Standard error codes: `UNAUTHORIZED` (`401`), `FORBIDDEN` (`403`), `NOT_FOUND` (`404`), `INVALID_STATE_TRANSITION` (`409`), `CONFLICT` (`409`), `FILE_TOO_LARGE` (`413`), `UNSUPPORTED_MEDIA_TYPE` (`415`), `VALIDATION_ERROR` (`422`), `RATE_LIMITED` (`429`), `UPSTREAM_AI_ERROR` (`502`), `INTERNAL_ERROR` (`500`).

---

## Endpoint Groups

### 1. Profile & Onboarding
- `GET /api/profile` → `200 { data: Profile }`
- `PATCH /api/profile` → Req: `{ displayName?, speakingGoals?, experienceLevel?, preferredTheme?, onboardingCompleted? }` → `200 { data: Profile }`

### 2. Presentations (PDF & PPTX, Max 25 MB, Max 40 Slides)
- `POST /api/presentations/upload-url` → Req: `{ fileName, fileType: 'pdf' | 'pptx', fileSizeBytes, title? }` → `201 { data: { presentationId, uploadUrl, storagePath, expiresAt } }`
- `POST /api/presentations/[presentationId]/confirm-upload` → `202 { data: { presentation, jobStatus: 'processing' } }` (or `200` if already ready)
- `GET /api/presentations/[presentationId]/status` → `200 { data: { id, status, slideCount, errorMessage } }`
- `POST /api/presentations/[presentationId]/retry` → `202 { data: { presentation, jobStatus: 'queued' } }` (`409` if not failed, `429` if max attempts reached)
- `GET /api/presentations` → `?page=1&limit=20` → `200 { data: Presentation[], meta }`
- `GET /api/presentations/[presentationId]` → `200 { data: { presentation, slides } }`
- `DELETE /api/presentations/[presentationId]` → `200 { data: { deleted: true } }`

### 3. Practice Sessions
- `POST /api/sessions` → Req: `{ title, sessionMode, interactionMode?, persona?, presentationId?, impromptuTopic? }` → `201 { data: PracticeSession }`
- `GET /api/sessions` → `?mode=&status=&page=1&limit=20` → `200 { data: PracticeSession[], meta }`
- `GET /api/sessions/[sessionId]` → `200 { data: { session, transcript, questions, evaluation } }`
- `PATCH /api/sessions/[sessionId]` → Req: `{ status?, currentSlideNumber?, durationSeconds? }` → `200 { data: PracticeSession }`
- `POST /api/sessions/[sessionId]/complete` → Req: `{ finalDurationSeconds? }` → `202 { data: { session, evaluationStatus: 'processing' } }`

### 4. Real-Time STT & Transcripts (Zero Audio Retention)
- `POST /api/stt/token` → Req: `{ sessionId }` → `200 { data: { token, expiresAt, wsUrl } }`
- `POST /api/sessions/[sessionId]/transcript` → Req: `{ segments: [{ clientEventId, sequenceNumber, text, startMs, endMs, slideNumber? }] }` → `200 { data: { insertedCount, wordCount } }`
- `GET /api/sessions/[sessionId]/transcript` → `200 { data: { transcript, segments } }`
- `POST /api/sessions/[sessionId]/analysis` → `200 { data: DeliveryFluencySummary }`

### 5. Audience Simulation, Q&A & Impromptu
- `POST /api/impromptu/topic` → Req: `{ category?, difficulty? }` → `200 { data: { topic, framingHint, prepSeconds } }`
- `POST /api/sessions/[sessionId]/questions` → Req: `{ triggerType, currentSlideNumber?, recentTranscriptWindow? }` → `201 { data: AudienceQuestion }`
- `GET /api/sessions/[sessionId]/questions` → `200 { data: { questions, answers } }`
- `POST /api/sessions/[sessionId]/answers` → Req: `{ questionId, answerText, durationSeconds? }` → `201 { data: { answer, followUpQuestion } }`

### 6. Evaluation & Analytics
- `GET /api/sessions/[sessionId]/evaluation` → `200 { data: { status, evaluation, metrics, errorMessage } }`
- `POST /api/sessions/[sessionId]/evaluation/retry` → `202 { data: { status: 'queued' } }`
- `GET /api/analytics` → `?range=30d&mode=` → `200 { data: AnalyticsSummary }`
