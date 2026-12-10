'use client';

import { useEffect, useRef, useState } from 'react';
import { useIsFetching } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { Logo } from './logo';

/** Full-screen brand splash: logo over a sliding loading bar. */
export const LoadingScreen = ({ className }: TClassName) => (
  <div
    role='status'
    aria-live='polite'
    className={cn(
      'bg-card fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6',
      className
    )}
  >
    <Logo className='scale-125' />
    <div className='bg-secondary h-1 w-40 overflow-hidden rounded-full'>
      <div className='bg-primary animate-loading-bar h-full w-2/5 rounded-full motion-reduce:animate-none' />
    </div>
    <span className='sr-only'>Loading CallPulse…</span>
  </div>
);

const MAX_MS = 4000;
const IDLE_MS = 600;

/**
 * Splash on every full load: stays until the first queries settle, then fades.
 * Never longer than MAX_MS; gone after IDLE_MS if nothing starts fetching.
 */
export const StartupScreen = () => {
  const fetching = useIsFetching();
  const started = useRef(false);
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>('show');

  useEffect(() => {
    if (fetching > 0) started.current = true;
    else if (started.current) setPhase((p) => (p === 'show' ? 'fade' : p));
  }, [fetching]);

  useEffect(() => {
    const idle = setTimeout(
      () => !started.current && setPhase('fade'),
      IDLE_MS
    );
    const max = setTimeout(
      () => setPhase((p) => (p === 'show' ? 'fade' : p)),
      MAX_MS
    );
    return () => {
      clearTimeout(idle);
      clearTimeout(max);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'fade') return;
    const t = setTimeout(() => setPhase('gone'), 300);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === 'gone') return null;
  return (
    <LoadingScreen
      className={cn(
        'transition-opacity duration-300',
        phase === 'fade' && 'pointer-events-none opacity-0'
      )}
    />
  );
};
