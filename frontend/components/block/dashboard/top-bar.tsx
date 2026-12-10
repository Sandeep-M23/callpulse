'use client';

import { Clock, Search } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ConnectionState } from '@/hooks/useLiveRun';
import { formatClock } from '@/utils/helpers/format';

interface TopBarProps {
  runs: RunSummary[];
  runQuery: string;
  onRunQueryChange: (value: string) => void;
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
}

/** Template search row: full-width search, then status pills. */
export const TopBar = ({
  runs,
  runQuery,
  onRunQueryChange,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  connection,
  lastUpdateAt,
  clockMs,
}: TopBarProps) => (
  <header className='flex flex-col gap-4'>
    <div className='lg:hidden'>
      <Logo />
    </div>

    <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
      {/* Desktop: filters the sidebar run list. Phones: the run picker below. */}
      <label className='border-input focus-within:ring-ring hidden flex-1 items-center gap-2.5 rounded-[12px] border px-4 py-3 focus-within:ring-2 lg:flex'>
        <Search className='text-muted-foreground size-4' aria-hidden />
        <span className='sr-only'>Search runs</span>
        <input
          value={runQuery}
          onChange={(event) => onRunQueryChange(event.target.value)}
          placeholder='Search runs here....'
          className='placeholder:text-status-neutral w-full bg-transparent text-xs font-medium outline-none'
        />
      </label>

      <div className='flex flex-col gap-3 sm:flex-1 sm:flex-row sm:items-center lg:hidden'>
        <Select value={selectedRunId ?? undefined} onValueChange={onSelectRun}>
          <SelectTrigger
            aria-label='Run'
            className='h-11 w-full rounded-xl text-xs sm:w-72'
          >
            <SelectValue placeholder='No runs yet' />
          </SelectTrigger>
          <SelectContent>
            {runs.map((run) => (
              <SelectItem key={run.runId} value={run.runId} className='text-xs'>
                {run.runId}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className='flex items-center gap-2 text-xs font-medium'>
          <Switch
            checked={followLatest}
            onCheckedChange={onFollowLatestChange}
          />
          Follow latest run
        </label>
      </div>

      <div className='flex items-center gap-3'>
        <div
          className='inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs'
          title='Simulated time: the latest event time seen in this run'
        >
          <Clock className='text-muted-foreground size-3.5' aria-hidden />
          <span className='sr-only'>Simulated time</span>
          <span className='font-semibold tabular-nums'>
            {formatClock(clockMs)}
          </span>
          <span className='text-muted-foreground'>sim</span>
        </div>
        <ConnectionStatus
          state={connection}
          lastUpdateAt={lastUpdateAt}
          className='lg:hidden'
        />
      </div>
    </div>
  </header>
);
