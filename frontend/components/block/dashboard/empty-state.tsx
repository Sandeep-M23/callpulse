import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { API_BASE_URL } from '@/utils/constants/api';

export const EmptyState = () => (
  <Card className='mx-auto max-w-2xl'>
    <CardHeader>
      <CardTitle>Waiting for the first run</CardTitle>
    </CardHeader>
    <CardContent className='text-muted-foreground space-y-3 text-sm'>
      <p>
        No call events have arrived yet. Start the simulator and this page picks
        up the run as soon as the first event lands, with no refresh needed.
      </p>
      <pre className='bg-muted text-foreground overflow-x-auto rounded-md p-3 font-mono text-xs'>
        {`node simulator/sim.mjs --url ${API_BASE_URL}/webhooks/calls \\\n  --secret <WEBHOOK_SECRET> --pack all --rate 3`}
      </pre>
    </CardContent>
  </Card>
);
