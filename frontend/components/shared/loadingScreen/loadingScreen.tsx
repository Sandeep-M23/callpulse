'use client';

import { cn } from 'cn';
import { useIsFetching } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '@/components/shared/logo/logo';

// Startup splash that fades out once the first data loads.
export const LoadingScreen = () => {
  const started = useRef(false);
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>('show');

  const fetching = useIsFetching();

  useEffect(() => {
    if (fetching > 0) started.current = true;
    else if (started.current) setPhase((p) => (p === 'show' ? 'fade' : p));
  }, [fetching]);

  useEffect(() => {
    const idle = setTimeout(() => !started.current && setPhase('fade'), 600);

    const max = setTimeout(
      () => setPhase((p) => (p === 'show' ? 'fade' : p)),
      4000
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
    <div
      role='status'
      aria-live='polite'
      className={cn(
        'bg-card fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 transition-opacity duration-300',
        phase === 'fade' && 'pointer-events-none opacity-0'
      )}
    >
      <Logo className='scale-125' />
      <div className='bg-secondary h-1 w-40 overflow-hidden rounded-full'>
        <div className='bg-brand animate-loading-bar h-full w-2/5 rounded-full motion-reduce:animate-none' />
      </div>
      <span className='sr-only'>Loading CallPulse…</span>
    </div>
  );
};
