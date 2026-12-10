'use client';

import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { formatClock, timeAgo } from '@/utils/helpers/format';

interface DashboardHeaderProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
}

export const DashboardHeader = ({
  runs,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  connection,
  lastUpdateAt,
  clockMs,
}: DashboardHeaderProps) => {
  const now = useNow(5_000);

  return (
    <header className='flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-end lg:justify-between'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-semibold tracking-tight'>CallPulse</h1>
        <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
      </div>

      <div className='flex flex-col gap-3 sm:flex-row sm:items-end'>
        <div className='space-y-1'>
          <span className='text-muted-foreground text-xs'>Sim clock</span>
          <div className='font-mono text-lg tabular-nums'>
            {formatClock(clockMs)}
          </div>
        </div>

        <div className='flex min-w-0 flex-col gap-1'>
          <Label
            htmlFor='run-selector'
            className='text-muted-foreground text-xs'
          >
            Run
          </Label>
          <Select
            value={selectedRunId ?? undefined}
            onValueChange={onSelectRun}
          >
            <SelectTrigger id='run-selector' className='w-full sm:w-80'>
              <SelectValue placeholder='No runs yet' />
            </SelectTrigger>
            <SelectContent>
              {runs.map((run) => (
                <SelectItem key={run.runId} value={run.runId}>
                  <span className='truncate font-mono text-xs'>
                    {run.runId}
                  </span>
                  <span className='text-muted-foreground ml-2 text-xs'>
                    {run.eventCount} events
                    {now ? ` · ${timeAgo(run.lastEventAt, now)}` : ''}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='flex items-center gap-2 pb-2'>
          <Switch
            id='follow-latest'
            checked={followLatest}
            onCheckedChange={onFollowLatestChange}
          />
          <Label htmlFor='follow-latest' className='text-sm'>
            Follow latest run
          </Label>
        </div>
      </div>
    </header>
  );
};
