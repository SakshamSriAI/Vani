# Vani — Real-Time Events & Streaming

## 1. Browser → Deepgram Direct Streaming
- **No custom WebSocket server** (`NEXT_PUBLIC_WS_BASE_URL` is unused in MVP).
- Browser calls `POST /api/stt/token` to obtain a short-lived Deepgram token and `wsUrl`.
- Browser opens WebSocket directly to Deepgram (`wss://api.deepgram.com/v1/listen`).
- **Interim transcripts (`is_final: false`):** Rendered in React state only; **never** sent to Next.js or stored in PostgreSQL.
- **Final transcripts (`is_final: true`):** Batched every ~2–3s to `POST /api/sessions/[id]/transcript` with:
  - `clientEventId` (UUID per finalized utterance for deduplication)
  - `sequenceNumber` (monotonic integer)
  - `startMs` / `endMs` normalized with `sessionOffsetMs` so WebSocket reconnects preserve monotonic timestamps.

## 2. Async Job Polling (Presentations & Evaluations)
- After `POST /api/presentations/[id]/confirm-upload` (`202`) → poll `GET /api/presentations/[id]/status` every `1500ms` until `status` is `'ready'` or `'failed'`.
- After `POST /api/sessions/[id]/complete` (`202`) → poll `GET /api/sessions/[id]/evaluation` every `1500ms` until `status` is `'completed'` or `'failed'`.
