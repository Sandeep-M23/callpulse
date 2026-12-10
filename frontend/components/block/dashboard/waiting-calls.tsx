import { WaitingCall } from '@/@types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';

const SLA_MS = 20_000;

interface WaitingCallsProps {
  runId: string;
  calls: WaitingCall[];
  /** The run's "now": waits are measured on the simulated clock. */
  clockMs: number | null;
}

export const WaitingCalls = ({ runId, calls, clockMs }: WaitingCallsProps) => (
  <Card>
    <CardHeader>
      <CardTitle className='flex items-center justify-between'>
        Calls waiting
        <span className='text-muted-foreground text-sm font-normal tabular-nums'>
          {calls.length}
        </span>
      </CardTitle>
    </CardHeader>
    <CardContent>
      {calls.length === 0 ? (
        <p className='text-muted-foreground py-6 text-center text-sm'>
          No one is waiting.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Call</TableHead>
              <TableHead>From</TableHead>
              <TableHead>Queue</TableHead>
              <TableHead className='text-right'>Waiting</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {calls.map((call) => {
              const wait =
                call.queuedAtMs !== null && clockMs !== null
                  ? clockMs - call.queuedAtMs
                  : null;
              const overSla = wait !== null && wait > SLA_MS;
              return (
                <TableRow key={call.callId}>
                  <TableCell className='font-mono text-xs'>
                    {shortId(call.callId, runId)}
                    {call.ringingAgentId && (
                      <span className='text-muted-foreground ml-2'>
                        ringing {shortId(call.ringingAgentId, runId)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className='tabular-nums'>
                    {call.from ?? '–'}
                  </TableCell>
                  <TableCell>{call.queue ?? '–'}</TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-medium tabular-nums',
                      overSla && 'text-rose-600 dark:text-rose-400'
                    )}
                  >
                    {formatDuration(wait)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </CardContent>
  </Card>
);
