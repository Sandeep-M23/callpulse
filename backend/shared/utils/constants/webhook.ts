export const DEFAULT_ACCOUNT_ID = 'default';
export const ACCOUNT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,62}$/;

export const WEBHOOK_BODY_LIMIT = '64kb';
export const MAX_ID_LENGTH = 255;

export const EVENT_TYPES = {
  CALL_QUEUED: 'call.queued',
  CALL_RINGING: 'call.ringing',
  CALL_ANSWERED: 'call.answered',
  CALL_ENDED: 'call.ended',
  AGENT_STATUS_CHANGED: 'agent.status_changed',
} as const;

export const AGENT_STATUSES = [
  'available',
  'on_call',
  'break',
  'offline',
] as const;
export const END_REASONS = ['completed', 'abandoned'] as const;

export const WEBHOOK_OUTCOMES = {
  ACCEPTED: 'accepted',
  DUPLICATE: 'duplicate',
  IGNORED_UNKNOWN_TYPE: 'ignored_unknown_type',
  REJECTED_SIGNATURE: 'rejected_signature',
  REJECTED_INVALID: 'rejected_invalid',
  ERROR: 'error',
} as const;
