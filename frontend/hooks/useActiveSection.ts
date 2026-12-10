import { useCallback, useEffect, useRef, useState } from 'react';

// Long enough for an in-page jump (and any smooth scroll) to settle.
const CLICK_LOCK_MS = 1_000;

/**
 * Id of the section nearest the top of the viewport, for nav highlighting.
 * A clicked link wins for a moment: sections near the bottom of the page
 * cannot scroll to the top, so the observer alone would pick the one above.
 */
export const useActiveSection = (ids: string[], enabled: boolean) => {
  const [active, setActive] = useState(ids[0]);
  const lockedUntil = useRef(0);
  const key = ids.join('|');

  useEffect(() => {
    if (!enabled) return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        }
        if (Date.now() < lockedUntil.current) return;
        const first = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        if (first) setActive(first[0]);
      },
      // The top band is hidden behind the sticky top bar.
      { rootMargin: '-96px 0px -55% 0px' }
    );
    for (const id of key.split('|')) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [key, enabled]);

  const select = useCallback((id: string) => {
    lockedUntil.current = Date.now() + CLICK_LOCK_MS;
    setActive(id);
  }, []);

  return [active, select] as const;
};
