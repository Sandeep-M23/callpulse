import { Skeleton } from '@/components/ui/skeleton';

// Placeholder tiles and panel shown while a run loads.
export const DashboardSkeleton = () => (
  <div className='flex flex-col gap-6' aria-busy aria-label='Loading run'>
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5'>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className='h-[76px] rounded-[16px]' />
      ))}
    </div>
    <Skeleton className='h-[440px] rounded-[20px]' />
  </div>
);
