import {
  ParseWebhookResult,
  PartialEventIds,
  WebhookEventType,
} from '../interfaces/webhook-event';
import {
  AGENT_STATUSES,
  END_REASONS,
  EVENT_TYPES,
  MAX_ID_LENGTH,
} from '../utils/constants/webhook';

type Json = Record<string, unknown>;

const KNOWN_TYPES = new Set<string>(Object.values(EVENT_TYPES));
const CALL_TYPES = new Set<string>([
  EVENT_TYPES.CALL_QUEUED,
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.CALL_ENDED,
]);
const AGENT_REQUIRED_TYPES = new Set<string>([
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.AGENT_STATUS_CHANGED,
]);

// Date-time with an explicit zone. Zone-less strings are rejected because
// Date.parse would read them in the server's local time.
const ISO_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|[+-](\d{2}):(\d{2}))$/;

const isPlainObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isAbsent = (value: unknown) => value === undefined || value === null;

/** Epoch ms for a strict ISO-8601 date-time, or null when unparseable. */
export const parseOccurredAt = (value: unknown): number | null => {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_TIME.exec(value);
  if (!match) return null;

  const [, year, month, day, hour, minute, second, offsetHour, offsetMinute] =
    match.map(Number);
  if (hour > 23 || minute > 59 || second > 59) return null;
  if (match[7] !== undefined && (offsetHour > 23 || offsetMinute > 59)) {
    return null;
  }

  // Date.parse rolls 2026-02-30 over to March; reject impossible dates.
  const calendar = new Date(Date.UTC(year, month - 1, day));
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() !== month - 1 ||
    calendar.getUTCDate() !== day
  ) {
    return null;
  }

  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
};

/** Error code for an id-like string field, or null when it is valid. */
const checkIdField = (body: Json, field: string, required: boolean) => {
  const value = body[field];
  if (isAbsent(value)) return required ? `missing_field:${field}` : null;
  if (typeof value !== 'string') return `invalid_value:${field}`;
  if (!value.trim()) return `missing_field:${field}`;
  if (value.length > MAX_ID_LENGTH) return `invalid_value:${field}`;
  return null;
};

const checkDataString = (data: Json, field: string, required: boolean) => {
  const value = data[field];
  if (isAbsent(value)) return required ? `missing_field:data.${field}` : null;
  if (typeof value !== 'string') return `invalid_value:data.${field}`;
  if (required && !value.trim()) return `missing_field:data.${field}`;
  return null;
};

const checkDataEnum = (
  data: Json,
  field: string,
  allowed: readonly string[]
) => {
  const value = data[field];
  if (isAbsent(value)) return `missing_field:data.${field}`;
  return typeof value === 'string' && allowed.includes(value)
    ? null
    : `invalid_value:data.${field}`;
};

const readableIds = (body: Json): PartialEventIds => {
  const ids: PartialEventIds = {};
  if (typeof body.run_id === 'string') ids.runId = body.run_id;
  if (typeof body.event_id === 'string') ids.eventId = body.event_id;
  if (typeof body.type === 'string') ids.type = body.type;
  return ids;
};

const checkEnvelope = (body: Json): string | null => {
  for (const field of ['event_id', 'run_id', 'type']) {
    const error = checkIdField(body, field, true);
    if (error) return error;
  }
  if (isAbsent(body.occurred_at)) return 'missing_field:occurred_at';
  if (parseOccurredAt(body.occurred_at) === null) return 'bad_occurred_at';
  if (!isAbsent(body.data) && !isPlainObject(body.data)) {
    return 'invalid_value:data';
  }
  return (
    checkIdField(body, 'call_id', false) ??
    checkIdField(body, 'agent_id', false)
  );
};

const checkTypeFields = (
  type: string,
  body: Json,
  data: Json
): string | null => {
  if (CALL_TYPES.has(type)) {
    const error = checkIdField(body, 'call_id', true);
    if (error) return error;
  }
  if (AGENT_REQUIRED_TYPES.has(type)) {
    const error = checkIdField(body, 'agent_id', true);
    if (error) return error;
  }

  switch (type) {
    case EVENT_TYPES.CALL_QUEUED:
      return (
        checkDataString(data, 'from', true) ??
        checkDataString(data, 'queue', true)
      );
    case EVENT_TYPES.CALL_ENDED:
      return checkDataEnum(data, 'reason', END_REASONS);
    case EVENT_TYPES.AGENT_STATUS_CHANGED:
      return (
        checkDataEnum(data, 'status', AGENT_STATUSES) ??
        checkDataString(data, 'name', false)
      );
    default:
      return null;
  }
};

/**
 * Validates a webhook body against the vendor contract. Order: JSON →
 * envelope (any type) → known type? → type-specific fields. Unknown types
 * with a valid envelope are reported as `known: false` so callers answer 2xx.
 */
export const parseWebhookEvent = (rawBody: Buffer): ParseWebhookResult => {
  let body: unknown;
  try {
    body = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return { ok: false, reason: 'invalid_json', ids: {} };
  }
  if (!isPlainObject(body)) {
    return { ok: false, reason: 'not_an_object', ids: {} };
  }

  const ids = readableIds(body);
  const envelopeError = checkEnvelope(body);
  if (envelopeError) return { ok: false, reason: envelopeError, ids };

  const type = body.type as string;
  const runId = body.run_id as string;
  const eventId = body.event_id as string;
  if (!KNOWN_TYPES.has(type)) {
    return { ok: true, known: false, ids: { runId, eventId, type } };
  }

  const data = isPlainObject(body.data) ? body.data : {};
  const typeError = checkTypeFields(type, body, data);
  if (typeError) return { ok: false, reason: typeError, ids };

  return {
    ok: true,
    known: true,
    event: {
      eventId,
      runId,
      type: type as WebhookEventType,
      occurredAtMs: parseOccurredAt(body.occurred_at) as number,
      callId: typeof body.call_id === 'string' ? body.call_id : null,
      agentId: typeof body.agent_id === 'string' ? body.agent_id : null,
      data,
      payload: body,
    },
  };
};
