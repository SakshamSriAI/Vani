# Vani — Session Lifecycle

## State Machine

```text
created ──▶ preparing ──▶ ready ──▶ active ⇄ paused ──▶ processing ──▶ completed
   │            │           │         │        │             │
   └────────────┴───────────┴─────────┴────────┴─────────────┴──▶ failed / cancelled
```

### Valid Transitions (Enforced in `src/server/modules/sessions/session-lifecycle.ts`)
- `created` → `preparing` | `ready` | `active` | `cancelled` | `failed`
- `preparing` → `ready` | `active` | `failed` | `cancelled`
- `ready` → `active` | `cancelled` | `failed`
- `active` → `paused` | `processing` | `failed` | `cancelled`
- `paused` → `active` | `processing` | `failed` | `cancelled`
- `processing` → `completed` | `failed`
- `completed`, `failed`, `cancelled` → terminal (read-only; cannot be restarted)

### Ownership of Transitions
- **User-triggered endpoints:**
  - `POST /api/sessions`: assigns initial status (`'created'`, or `'preparing'` if linked presentation is still `'pending_upload'` or `'processing'`).
  - `POST /api/sessions/[sessionId]/start`: atomically transitions `'created' | 'ready'` (or `'preparing'` once a linked presentation reaches `'ready'`) → `'active'` (idempotent if already `'active'`). **Presentation-linked sessions cannot start until their presentation status is `'ready'`** (`409 INVALID_STATE_TRANSITION` otherwise). Paused and terminal sessions cannot be started via `/start` (`409`).
- **Server-controlled transitions:** `processing` → `completed` / `failed` are controlled exclusively by server-side completion & background workers. Clients cannot submit arbitrary target statuses.

## Interaction Modes
1. **`live_interaction`:** Live pause detection triggers `POST /api/sessions/[id]/questions` (`triggerType: 'live_pause'`) during `active` state.
2. **`post_qa`:** Presenter finishes delivery, then enters post-presentation Q&A (`triggerType: 'post_presentation'`) before calling `POST .../complete`.
3. **`full_simulation`:** Combines `live_interaction` pauses during delivery with `post_qa` afterward.
