import { ApiError } from '@/server/security/errors';
import type { SessionStatus } from '@/types/domain';

/**
 * Allowed state transitions across the entire practice session lifecycle.
 * Matches the CHECK constraint in supabase/migrations/0001_core_schema.sql.
 */
export const SESSION_TRANSITIONS: Record<SessionStatus, readonly SessionStatus[]> = {
  created: ['preparing', 'ready', 'active', 'cancelled', 'failed'],
  preparing: ['ready', 'active', 'failed', 'cancelled'],
  ready: ['active', 'cancelled', 'failed'],
  active: ['paused', 'processing', 'failed', 'cancelled'],
  paused: ['active', 'processing', 'failed', 'cancelled'],
  processing: ['completed', 'failed'],
  completed: [],
  failed: [],
  cancelled: [],
};

export const TERMINAL_SESSION_STATUSES: readonly SessionStatus[] = [
  'completed',
  'failed',
  'cancelled',
];

export const STARTABLE_SESSION_STATUSES: readonly SessionStatus[] = [
  'created',
  'ready',
];

export const PRESENTATION_STARTABLE_SESSION_STATUSES: readonly SessionStatus[] = [
  'created',
  'preparing',
  'ready',
];

export function canTransitionSessionStatus(from: SessionStatus, to: SessionStatus): boolean {
  return SESSION_TRANSITIONS[from].includes(to);
}

export function assertValidSessionTransition(from: SessionStatus, to: SessionStatus): void {
  if (!canTransitionSessionStatus(from, to)) {
    throw new ApiError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot transition session from '${from}' to '${to}'.`
    );
  }
}
