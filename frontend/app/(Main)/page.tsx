import { BackendStatus } from '@/components/shared/backend-status';

export default function Home() {
  return (
    <div className='flex flex-col gap-4'>
      <h1 className='text-2xl font-semibold'>Live dashboard</h1>
      <BackendStatus />
    </div>
  );
}
