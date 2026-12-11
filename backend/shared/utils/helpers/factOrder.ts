// Earlier by (occurred_at, event id); one total order keeps every "earliest wins" merge order-independent
export const isBefore = (
  atMs: number,
  id: string,
  currentAtMs: number | null,
  currentId: string | null
): boolean => {
  if (currentAtMs === null) return true;
  if (atMs !== currentAtMs) return atMs < currentAtMs;
  return currentId === null || id < currentId;
};

// Later by (occurred_at, event id), for "latest wins" merges; ids compare as plain strings
export const isAfter = (
  atMs: number,
  id: string,
  currentAtMs: number | null,
  currentId: string | null
): boolean => {
  if (currentAtMs === null) return true;
  if (atMs !== currentAtMs) return atMs > currentAtMs;
  return currentId === null || id > currentId;
};
