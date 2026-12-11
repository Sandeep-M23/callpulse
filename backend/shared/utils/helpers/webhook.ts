import { Json, PartialEventIds } from '../../interfaces/webhookEvent';
import { ISO_DATE_TIME, MAX_ID_LENGTH } from '../constants/webhook';
import { isAbsent } from './guards';

// Epoch ms for a strict ISO-8601 date-time with a zone, or null when unparseable
export const parseOccurredAt = (value: unknown): number | null => {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_TIME.exec(value);
  if (!match) return null;

  // Reject out-of-range clock and offset parts
  const [, year, month, day, hour, minute, second, offsetHour, offsetMinute] =
    match.map(Number);
  if (hour > 23 || minute > 59 || second > 59) return null;
  if (match[7] !== undefined && (offsetHour > 23 || offsetMinute > 59)) {
    return null;
  }

  // Date.parse rolls 2026-02-30 over to March, so reject impossible dates first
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

// Error code for an id-like top-level field, or null when it is valid
export const checkIdField = (body: Json, field: string, required: boolean) => {
  const value = body[field];
  if (isAbsent(value)) return required ? `missing_field:${field}` : null;
  if (typeof value !== 'string') return `invalid_value:${field}`;
  if (!value.trim()) return `missing_field:${field}`;
  if (value.length > MAX_ID_LENGTH) return `invalid_value:${field}`;
  return null;
};

// Error code for a string field inside data, or null when it is valid
export const checkDataString = (
  data: Json,
  field: string,
  required: boolean
) => {
  const value = data[field];
  if (isAbsent(value)) return required ? `missing_field:data.${field}` : null;
  if (typeof value !== 'string') return `invalid_value:data.${field}`;
  if (required && !value.trim()) return `missing_field:data.${field}`;
  return null;
};

// Error code for a required enum field inside data, or null when it is allowed
export const checkDataEnum = (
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

// Ids readable from a body even when it is rejected, for the delivery log
export const readableIds = (body: Json): PartialEventIds => {
  const ids: PartialEventIds = {};
  if (typeof body.run_id === 'string') ids.runId = body.run_id;
  if (typeof body.event_id === 'string') ids.eventId = body.event_id;
  if (typeof body.type === 'string') ids.type = body.type;
  return ids;
};
