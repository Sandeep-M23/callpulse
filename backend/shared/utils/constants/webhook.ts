// Largest webhook body accepted before answering 413
export const WEBHOOK_BODY_LIMIT = '64kb';

// Longest id accepted for run, event, call and agent ids
export const MAX_ID_LENGTH = 255;

// Event types the vendor sends
export const EVENT_TYPES = {
  CALL_QUEUED: 'call.queued',
  CALL_RINGING: 'call.ringing',
  CALL_ANSWERED: 'call.answered',
  CALL_ENDED: 'call.ended',
  AGENT_STATUS_CHANGED: 'agent.status_changed',
} as const;

// Every event type we know how to store and project
export const KNOWN_EVENT_TYPES = new Set<string>(Object.values(EVENT_TYPES));

// Event types that belong to a call and must carry call_id
export const CALL_EVENT_TYPES = new Set<string>([
  EVENT_TYPES.CALL_QUEUED,
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.CALL_ENDED,
]);

// Event types that touch an agent and must carry agent_id
export const AGENT_EVENT_TYPES = new Set<string>([
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.AGENT_STATUS_CHANGED,
]);

// Values allowed in agent.status_changed data.status
export const AGENT_STATUSES = [
  'available',
  'on_call',
  'break',
  'offline',
] as const;

// Values allowed in call.ended data.reason
export const END_REASONS = ['completed', 'abandoned'] as const;

// What happened to a delivery, as recorded in webhook_logs
export const WEBHOOK_OUTCOMES = {
  ACCEPTED: 'accepted',
  DUPLICATE: 'duplicate',
  IGNORED_UNKNOWN_TYPE: 'ignored_unknown_type',
  REJECTED_SIGNATURE: 'rejected_signature',
  REJECTED_INVALID: 'rejected_invalid',
  ERROR: 'error',
} as const;

// X-Signature header format: sha256=<64 hex chars>
export const SIGNATURE_PATTERN = /^sha256=([0-9a-f]{64})$/i;

// ISO-8601 date-time with an explicit zone; zone-less strings would parse in server-local time
export const ISO_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|[+-](\d{2}):(\d{2}))$/;
