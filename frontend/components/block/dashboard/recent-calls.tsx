import { RecentCall } from '@/@types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatClock, formatDuration, shortId } from '@/utils/helpers/format';
import { OutcomeBadge } from './status-badge';

interface RecentCallsProps {
  runId: string;
  calls: RecentCall[];
}

export const RecentCalls = ({ runId, calls }: RecentCallsProps) => (
  <Card>
    <CardHeader>
      <CardTitle>Recent calls</CardTitle>
    </CardHeader>
    <CardContent>
      {calls.length === 0 ? (
        <p className='text-muted-foreground py-6 text-center text-sm'>
          No answered or ended calls yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Call</TableHead>
              <TableHead>Outcome</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead className='text-right'>Wait</TableHead>
              <TableHead className='text-right'>Last event</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {calls.map((call) => (
              <TableRow key={call.callId}>
                <TableCell className='font-mono text-xs'>
                  {shortId(call.callId, runId)}
                </TableCell>
                <TableCell>
                  <OutcomeBadge outcome={call.outcome} />
                </TableCell>
                <TableCell className='font-mono text-xs'>
                  {shortId(call.agentId, runId)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {formatDuration(call.waitMs)}
                </TableCell>
                <TableCell className='text-muted-foreground text-right font-mono text-xs tabular-nums'>
                  {formatClock(call.lastEventMs)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </CardContent>
  </Card>
);
