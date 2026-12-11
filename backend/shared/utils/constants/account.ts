// Tenant used when a request names no account
export const DEFAULT_ACCOUNT_ID = 'default';

// Allowed account ids: lowercase, digits, '-' and '_', up to 63 chars
export const ACCOUNT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,62}$/;

// How long a found webhook secret stays cached
export const SECRET_FOUND_TTL_MS = 60_000;

// Kept short so a newly created account starts working quickly
export const SECRET_MISSING_TTL_MS = 5_000;
