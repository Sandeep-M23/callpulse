import { LogoMark } from '@/components/shared/logo';
import { API_BASE_URL } from '@/utils/constants/api';

export const EmptyState = () => (
  <div className='bg-card shadow-card mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-[20px] px-6 py-12 text-center'>
    <LogoMark className='size-12' />
    <div className='space-y-1.5'>
      <h2 className='text-lg font-semibold'>Waiting for the first run</h2>
      <p className='text-subtle-foreground max-w-md text-sm'>
        No call events have arrived yet. Start the simulator; this page picks
        the run up as soon as the first event lands.
      </p>
    </div>
    <pre className='bg-surface-raised w-full overflow-x-auto rounded-xl p-4 text-left font-mono text-xs'>
      {`node simulator/sim.mjs \\\n  --url ${API_BASE_URL}/webhooks/calls \\\n  --secret <WEBHOOK_SECRET> --pack all --rate 3`}
    </pre>
  </div>
);
