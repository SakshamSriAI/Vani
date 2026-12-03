# Vani — Frontend–Backend Handoff

**Updated:** Phase 1B Foundation

---

## Key Alignment Notes for Frontend

1. **Same-Origin API:** Leave `NEXT_PUBLIC_API_BASE_URL=""` and `NEXT_PUBLIC_WS_BASE_URL=""`. All backend endpoints are served from `/api/*`.
2. **Presentation Upload (3-Step Direct-to-Storage):**
   - Supported types: **PDF and PPTX only** (legacy `.ppt` is deferred).
   - Hard limits: **25 MB** max file size, **40 slides** max.
   - Flow: `POST /api/presentations/upload-url` → `PUT` file to `uploadUrl` → `POST /api/presentations/[id]/confirm-upload` (`202`) → poll `GET /api/presentations/[id]/status`.
3. **Zero Audio Retention:** Raw audio is streamed to Deepgram and discarded. Do not build audio-playback storage UI for historical sessions.
4. **Metric Terminology (`Delivery Fluency`):**
   - Replace any "Confidence Score" UI label with **`Delivery Fluency`** (`deliveryFluencyScore`, `0–100`).
   - Content quality is returned separately (`contentScore`, `0–100`).
   - If `insufficientSpeechData === true` (< 15s speech or < 20 words), `deliveryFluencyScore` is `null`; display an "Insufficient speech data for fluency score" notice.
5. **Shared TypeScript Types:** Import all API request/response and domain types from `@/types/api` and `@/types/domain`.
