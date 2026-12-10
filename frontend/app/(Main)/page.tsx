import {
  Dashboard,
  DashboardSkeleton,
} from '@/components/block/dashboard/dashboard';
import { Suspense } from 'react';

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className='mx-auto w-full max-w-[1600px] p-4 sm:p-5'>
          <DashboardSkeleton />
        </div>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
