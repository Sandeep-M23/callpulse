import { Suspense } from 'react';
import {
  Dashboard,
  DashboardSkeleton,
} from '@/components/block/dashboard/dashboard';

// The dashboard reads ?run= and live data, so it renders per request inside
// Suspense; the skeleton is the prerendered shell.
export default function Home() {
  return (
    <Suspense
      fallback={
        <div className='mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6'>
          <DashboardSkeleton />
        </div>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
