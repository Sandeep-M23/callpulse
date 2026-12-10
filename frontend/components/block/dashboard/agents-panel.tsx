import { AgentView } from '@/@types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDuration, shortId } from '@/utils/helpers/format';
import { AgentStatusBadge } from './status-badge';

interface AgentsPanelProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
}

export const AgentsPanel = ({ runId, agents, clockMs }: AgentsPanelProps) => (
  <Card>
    <CardHeader>
      <CardTitle className='flex items-center justify-between'>
        Agents
        <span className='text-muted-foreground text-sm font-normal tabular-nums'>
          {agents.length}
        </span>
      </CardTitle>
    </CardHeader>
    <CardContent>
      {agents.length === 0 ? (
        <p className='text-muted-foreground py-6 text-center text-sm'>
          No agents yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className='text-right'>For</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agents.map((agent) => (
              <TableRow key={agent.agentId}>
                <TableCell>
                  <div className='font-medium'>
                    {agent.name ?? 'Unnamed agent'}
                  </div>
                  <div className='text-muted-foreground font-mono text-xs'>
                    {shortId(agent.agentId, runId)}
                  </div>
                </TableCell>
                <TableCell>
                  <AgentStatusBadge status={agent.status} />
                </TableCell>
                <TableCell className='text-muted-foreground text-right tabular-nums'>
                  {agent.statusAtMs !== null && clockMs !== null
                    ? formatDuration(clockMs - agent.statusAtMs)
                    : '–'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </CardContent>
  </Card>
);
