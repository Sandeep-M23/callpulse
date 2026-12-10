/**
 * Total order on facts: by occurred_at, then by event id. Using it for
 * every "earliest wins" / "latest wins" decision makes each merge commutative,
 * so the final state never depends on arrival order. Event ids compare as
 * plain strings: deterministic, even if "e9" > "e31".
 */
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
