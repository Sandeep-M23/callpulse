// After this many failed attempts an event is quarantined
export const MAX_PROJECTION_ATTEMPTS = 5;

// First retry delay; doubles each attempt (1 s, 2 s, 4 s, 8 s)
export const RETRY_BASE_SECONDS = 1;
