import { Json } from '../../interfaces/webhookEvent';

// A JSON object: not null and not an array
export const isPlainObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Missing from the payload (undefined or null)
export const isAbsent = (value: unknown) =>
  value === undefined || value === null;
