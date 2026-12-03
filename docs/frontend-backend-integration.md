# Vani — Frontend–Backend Integration Contract

> **Status:** Initialized in Phase 0.  
> **Rule:** Never invent backend endpoints, payloads, or schemas in frontend code. All unconfirmed items below are marked **Pending backend confirmation** until verified with the Backend Antigravity Chat.

---

## 1. Backend Base URL & Environment Configuration

| Variable | Purpose | Status |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Base HTTP URL for Vani backend API | Pending backend confirmation |
| `NEXT_PUBLIC_WS_BASE_URL` | Base WebSocket URL (if WS is used) | Pending backend confirmation |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (if Supabase is used) | Pending backend confirmation |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key (if Supabase is used) | Pending backend confirmation |

- **CORS / Proxy Strategy:** Pending backend confirmation (direct CORS vs. Next.js rewrites/BFF routes).

---

## 2. Authentication & Session Handling

- **Auth Provider / Mechanism:** Pending backend confirmation (e.g., Supabase Auth JWT vs. custom cookie/token auth).
- **Token Transport:** Pending backend confirmation (`Authorization: Bearer <token>` header vs. `HttpOnly` cookies).
- **User Profile & Onboarding Fields:** Pending backend confirmation (e.g., display name, speaking goals, experience level, preferred theme).
- **Session Refresh / Expiry Handling:** Pending backend confirmation.

---

## 3. API Request & Response Conventions

- **Content-Type:** JSON (`application/json`) for standard requests; `multipart/form-data` expected for audio/presentation file uploads (Pending backend confirmation).
- **Response Envelope:** Pending backend confirmation (e.g., direct resource JSON vs. `{ data, meta }` wrapper).
- **Pagination / Filtering:** Pending backend confirmation (for session history and analytics).

---

## 4. Error Response Format

- **Standard Error Shape:** Pending backend confirmation (e.g., `{ error: { code, message, details? } }` or `{ detail }`).
- **HTTP Status Conventions:** Pending backend confirmation (`401` unauthenticated, `403` forbidden, `413` payload too large, `422` validation error, `429` rate limit, `5xx` server error).

---

## 5. Audio Recording & Transcription

- **Supported Audio Formats / Codecs:** Pending backend confirmation (browser `MediaRecorder` typically outputs `audio/webm;codecs=opus` or `audio/mp4` on Safari).
- **Upload / Streaming Flow:** Pending backend confirmation (post-recording file upload vs. chunked streaming).
- **Transcription Endpoint & Schema:** Pending backend confirmation (transcript text, word-level timestamps, speaker segments).

---

## 6. Speech Analysis & AI Coaching

- **Analysis Endpoint & Schema:** Pending backend confirmation.
- **Expected Metrics:** Confidence, clarity, pace (WPM), pauses, filler words, delivery notes, and AI-powered improvement recommendations (exact field names and score ranges pending backend confirmation).

---

## 7. Presentation File Uploads & Slide Processing

- **Supported File Types & Size Limit:** PPT, PPTX, PDF (exact max file size pending backend confirmation).
- **Upload & Parse Endpoint:** Pending backend confirmation.
- **Slide Representation:** Pending backend confirmation (server-rendered slide images/URLs + extracted slide text/notes + deck ID).

---

## 8. Live Audience Q&A & Judge Simulation

- **Pause-Triggered Question Generation:** Pending backend confirmation (how pauses are signaled and how context-aware questions are returned).
- **Post-Presentation Judging Session:** Pending backend confirmation (endpoints, turn-taking structure, microphone answer submission, and final judging evaluation schema).

---

## 9. Impromptu Speaking

- **Topic Generation Endpoint:** Pending backend confirmation (categories, difficulty, prep time metadata).
- **Spontaneous Speech Evaluation:** Pending backend confirmation (whether it shares the Practice analysis pipeline or uses a dedicated endpoint).

---

## 10. Session History & Performance Analytics

- **Session List & Detail Endpoints:** Pending backend confirmation.
- **Dashboard Aggregates:** Pending backend confirmation (historical score trends, delivery breakdown, content understanding metrics, recommendations).

---

## 11. Streaming Communication (WebSocket / SSE)

- **Protocol Choice:** Pending backend confirmation (REST polling vs. Server-Sent Events vs. WebSockets).
- **Event Definitions:** Pending backend confirmation (connection auth, audio chunk events, transcript delta events, audience question events, error/reconnect events).

---

## 12. Pending Backend Decisions Summary

1. Backend framework, local dev port, and CORS configuration.
2. Authentication mechanism (Supabase Auth vs. custom) and user/onboarding schema.
3. Audio format requirements and upload vs. streaming architecture.
4. Exact REST/WS/SSE endpoints and JSON schemas for Practice, Presentation, Impromptu, and Dashboard.
5. Presentation upload size limits and slide-parsing output format.
