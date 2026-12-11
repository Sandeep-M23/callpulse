'use client';

import { AnimatedNumberProps } from '@/@types/components/shared.types';
import { NUMBER_TWEEN_MS } from '@/utils/constants/motion';
import { useEffect, useRef, useState } from 'react';

// Number that counts from its last value to the new one instead of jumping; instant when reduced motion is preferred.
export const AnimatedNumber = ({
  value,
  format = (n) => String(Math.round(n)),
  durationMs = NUMBER_TWEEN_MS,
}: AnimatedNumberProps) => {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    if (from === value) return;

    // Ease out from the current on-screen value, so a change mid-count carries on smoothly
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = reduced ? 1 : Math.min((now - start) / durationMs, 1);
      const next = from + (value - from) * (1 - (1 - t) ** 3);
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return <>{format(shown)}</>;
};
