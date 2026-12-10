import { RecentCall } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatClock, formatDuration, shortId } from '@/utils/helpers/format';
import { OutcomeBadge } from './status-badge';

const SLA_MS = 20_000;

export const RecentCalls = ({
  runId,
  calls,
}: {
  runId: string;
  calls: RecentCall[];
}) => (
  <Panel
    title='Recent calls'
    description='Answered or ended, most recent activity first'
    contentClassName='p-0'
  >
    {calls.length === 0 ? (
      <p className='text-muted-foreground grid min-h-40 place-items-center p-5 text-sm'>
        No answered or ended calls yet.
      </p>
    ) : (
      <div className='max-h-[360px] overflow-y-auto'>
        <Table>
          <TableHeader className='bg-card sticky top-0 z-10'>
            <TableRow className='hover:bg-transparent'>
              <TableHead className='pl-5'>Call</TableHead>
              <TableHead>Outcome</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead className='text-right'>Wait</TableHead>
              <TableHead className='hidden pr-5 text-right sm:table-cell'>
                Last event
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {calls.map((call) => (
              <TableRow key={call.callId}>
                <TableCell className='pl-5 font-mono text-xs'>
                  {shortId(call.callId, runId)}
                </TableCell>
                <TableCell>
                  <OutcomeBadge outcome={call.outcome} />
                </TableCell>
                <TableCell className='text-muted-foreground font-mono text-xs'>
                  {call.agentId ? shortId(call.agentId, runId) : '–'}
                </TableCell>
                <TableCell
                  className={cn(
                    'text-right tabular-nums',
                    call.waitMs !== null &&
                      call.waitMs > SLA_MS &&
                      'text-status-critical font-medium'
                  )}
                >
                  {formatDuration(call.waitMs)}
                </TableCell>
                <TableCell className='text-muted-foreground hidden pr-5 text-right font-mono text-xs tabular-nums sm:table-cell'>
                  {formatClock(call.lastEventMs)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )}
  </Panel>
);
