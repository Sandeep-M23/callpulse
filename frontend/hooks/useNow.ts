import { useEffect, useState } from 'react';

/**
 * Wall-clock time, refreshed every interval. Null until mounted, so nothing
 * time-dependent renders during prerendering.
 */
export const useNow = (intervalMs = 1_000): number | null => {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [intervalMs]);
  return now;
};
