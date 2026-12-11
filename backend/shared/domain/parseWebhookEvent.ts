import {
  Json,
  ParseWebhookResult,
  WebhookEventType,
} from '../interfaces/webhookEvent';
import {
  AGENT_EVENT_TYPES,
  AGENT_STATUSES,
  CALL_EVENT_TYPES,
  END_REASONS,
  EVENT_TYPES,
  KNOWN_EVENT_TYPES,
} from '../utils/constants/webhook';
import { isAbsent, isPlainObject } from '../utils/helpers/guards';
import {
  checkDataEnum,
  checkDataString,
  checkIdField,
  parseOccurredAt,
  readableIds,
} from '../utils/helpers/webhook';

// Fields every event needs, whatever its type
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

// Fields required by a specific known type
const checkTypeFields = (
  type: string,
  body: Json,
  data: Json
): string | null => {
  if (CALL_EVENT_TYPES.has(type)) {
    const error = checkIdField(body, 'call_id', true);
    if (error) return error;
  }
  if (AGENT_EVENT_TYPES.has(type)) {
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

// Validates a body: JSON, then envelope, then known type, then type fields; unknown types come back known: false so callers answer 2xx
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

  // Envelope errors still report whatever ids could be read
  const ids = readableIds(body);
  const envelopeError = checkEnvelope(body);
  if (envelopeError) return { ok: false, reason: envelopeError, ids };

  // Valid envelope with a type we do not handle
  const type = body.type as string;
  const runId = body.run_id as string;
  const eventId = body.event_id as string;
  if (!KNOWN_EVENT_TYPES.has(type)) {
    return { ok: true, known: false, ids: { runId, eventId, type } };
  }

  const data = isPlainObject(body.data) ? body.data : {};
  const typeError = checkTypeFields(type, body, data);
  if (typeError) return { ok: false, reason: typeError, ids };

  // Normalised event ready for storage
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
