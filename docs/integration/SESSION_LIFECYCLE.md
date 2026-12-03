# Vani — Session Lifecycle

## State Machine

```text
created ──▶ preparing ──▶ ready ──▶ active ⇄ paused ──▶ processing ──▶ completed
   │            │           │         │        │             │
   └────────────┴───────────┴─────────┴────────┴─────────────┴──▶ failed / cancelled
```

### Valid Transitions
- `created` → `preparing` | `ready` | `cancelled`
- `preparing` → `ready` | `failed` | `cancelled`
- `ready` → `active` | `cancelled`
- `active` → `paused` | `processing` | `failed` | `cancelled`
- `paused` → `active` | `processing` | `cancelled`
- `processing` → `completed` | `failed`
- `completed`, `failed`, `cancelled` → terminal (read-only)

## Interaction Modes
1. **`live_interaction`:** Live pause detection triggers `POST /api/sessions/[id]/questions` (`triggerType: 'live_pause'`) during `active` state.
2. **`post_qa`:** Presenter finishes delivery, then enters post-presentation Q&A (`triggerType: 'post_presentation'`) before calling `POST .../complete`.
3. **`full_simulation`:** Combines `live_interaction` pauses during delivery with `post_qa` afterward.
