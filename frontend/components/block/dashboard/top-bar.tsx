'use client';

import { ChevronRight, Clock } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { ThemeToggle } from '@/components/shared/theme-toggle';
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
import { BrandMark } from './sidebar';

interface TopBarProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
}

/** Template header: breadcrumb left, pills right. Run controls move here on small screens. */
export const TopBar = ({
  runs,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  connection,
  lastUpdateAt,
  clockMs,
}: TopBarProps) => (
  <header className='flex flex-col gap-4 py-2 lg:py-6'>
    <div className='flex items-center justify-between lg:hidden'>
      <BrandMark />
      <ThemeToggle />
    </div>

    <div className='flex flex-wrap items-center justify-between gap-3'>
      <nav
        aria-label='Breadcrumb'
        className='flex min-w-0 items-center gap-1 text-lg'
      >
        <span>Live operations</span>
        {selectedRunId && (
          <>
            <ChevronRight
              className='text-muted-foreground size-3 shrink-0'
              aria-hidden
            />
            <span className='truncate' aria-current='page'>
              {selectedRunId}
            </span>
          </>
        )}
      </nav>

      <div className='flex items-center gap-3'>
        <div
          className='bg-surface-raised inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs shadow-[0_1px_3px_#0508114d]'
          title='Simulated time: the latest event time seen in this run'
        >
          <Clock className='text-subtle-foreground size-3.5' aria-hidden />
          <span className='sr-only'>Simulated time</span>
          <span className='font-medium tabular-nums'>
            {formatClock(clockMs)}
          </span>
          <span className='text-muted-foreground'>sim</span>
        </div>
        <div className='lg:hidden'>
          <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
        </div>
      </div>
    </div>

    {/* Small screens: the sidebar is hidden, so run selection lives here. */}
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center lg:hidden'>
      <Select value={selectedRunId ?? undefined} onValueChange={onSelectRun}>
        <SelectTrigger
          aria-label='Run'
          className='bg-surface-raised h-9 w-full rounded-full border-0 text-xs sm:w-80'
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
      <label className='text-subtle-foreground flex items-center gap-2 text-xs'>
        <Switch checked={followLatest} onCheckedChange={onFollowLatestChange} />
        Follow latest run
      </label>
    </div>
  </header>
);
