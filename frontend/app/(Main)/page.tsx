import { Suspense } from 'react';
import { Dashboard } from '@/components/block/dashboard/dashboard';
import { Skeleton } from '@/components/ui/skeleton';

// The dashboard reads ?run= and live data, so it renders per request inside
// Suspense; the skeleton is the prerendered shell.
export default function Home() {
  return (
    <Suspense fallback={<Skeleton className='mx-auto h-96 w-full max-w-7xl' />}>
      <Dashboard />
    </Suspense>
  );
}
