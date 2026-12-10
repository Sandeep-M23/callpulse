import { Radio } from 'lucide-react';
import { API_BASE_URL } from '@/utils/constants/api';

export const EmptyState = () => (
  <div className='bg-card mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-2xl px-6 py-12 text-center sm:px-[30px]'>
    <span className='bg-primary/15 text-primary grid size-12 place-items-center rounded-full'>
      <Radio className='size-5' aria-hidden />
    </span>
    <div className='space-y-1.5'>
      <h2 className='text-lg font-medium'>Waiting for the first run</h2>
      <p className='text-subtle-foreground max-w-md text-sm'>
        No call events have arrived yet. Start the simulator; this page picks
        the run up as soon as the first event lands.
      </p>
    </div>
    <pre className='bg-surface-raised w-full overflow-x-auto rounded-lg p-4 text-left font-mono text-xs'>
      {`node simulator/sim.mjs \\\n  --url ${API_BASE_URL}/webhooks/calls \\\n  --secret <WEBHOOK_SECRET> --pack all --rate 3`}
    </pre>
  </div>
);
