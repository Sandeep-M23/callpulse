'use client';

import { Clock, Headset } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { ThemeToggle } from '@/components/shared/theme-toggle';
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

interface AppHeaderProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
}

export const AppHeader = ({
  runs,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  connection,
  lastUpdateAt,
  clockMs,
}: AppHeaderProps) => {
  const now = useNow(5_000);

  return (
    <header className='bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20 border-b backdrop-blur'>
      <div className='mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:gap-6'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <span className='bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg'>
              <Headset className='size-4' aria-hidden />
            </span>
            <div className='leading-tight'>
              <div className='text-sm font-semibold tracking-tight'>
                CallPulse
              </div>
              <div className='text-muted-foreground text-xs'>
                Live operations
              </div>
            </div>
          </div>
          <div className='lg:hidden'>
            <ThemeToggle />
          </div>
        </div>

        <div className='bg-border hidden h-8 w-px lg:block' aria-hidden />

        <div className='flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center'>
          <Select
            value={selectedRunId ?? undefined}
            onValueChange={onSelectRun}
          >
            <SelectTrigger
              aria-label='Run'
              className='h-8 w-full min-w-0 font-mono text-xs sm:w-[340px]'
            >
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
          <div className='flex items-center gap-2'>
            <Switch
              id='follow-latest'
              checked={followLatest}
              onCheckedChange={onFollowLatestChange}
            />
            <Label
              htmlFor='follow-latest'
              className='text-muted-foreground text-xs font-normal'
            >
              Follow latest run
            </Label>
          </div>
        </div>

        <div className='flex items-center gap-2'>
          <div
            className='text-muted-foreground inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs'
            title='Simulated time: the latest event time seen in this run'
          >
            <Clock className='size-3.5' aria-hidden />
            <span className='sr-only'>Simulated time</span>
            <span className='text-foreground font-mono font-medium tabular-nums'>
              {formatClock(clockMs)}
            </span>
            <span>sim</span>
          </div>
          <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
          <div className='hidden lg:block'>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
};
