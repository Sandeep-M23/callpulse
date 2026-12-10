'use client';

import { Clock, Settings } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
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
import { SLA_TARGET_OPTIONS } from './sla';

interface TopBarProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  slaTarget: number;
  onSlaTargetChange: (value: number) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
}

type SettingsProps = Pick<
  TopBarProps,
  'followLatest' | 'onFollowLatestChange' | 'slaTarget' | 'onSlaTargetChange'
>;

const SettingsButton = ({
  followLatest,
  onFollowLatestChange,
  slaTarget,
  onSlaTargetChange,
}: SettingsProps) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type='button'
        aria-label='Settings'
        className='bg-card shadow-card hover:text-primary focus-visible:ring-ring data-[state=open]:text-primary grid size-10 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2'
      >
        <Settings className='size-4' aria-hidden />
      </button>
    </PopoverTrigger>
    <PopoverContent align='end' className='w-72 space-y-4 rounded-[12px] p-4'>
      <h2 className='text-label-foreground text-xs font-semibold tracking-wide uppercase'>
        Settings
      </h2>
      <div className='flex items-center justify-between gap-3'>
        <Label htmlFor='follow-latest' className='flex-col items-start gap-0.5'>
          <span className='text-sm font-medium'>Follow latest run</span>
          <span className='text-muted-foreground text-xs font-normal'>
            Switch to new runs as they start
          </span>
        </Label>
        <Switch
          id='follow-latest'
          checked={followLatest}
          onCheckedChange={onFollowLatestChange}
        />
      </div>
      <div className='flex items-center justify-between gap-3'>
        <div className='space-y-0.5'>
          <p className='text-sm font-medium'>SLA target</p>
          <p className='text-muted-foreground text-xs'>
            Alert below this service level
          </p>
        </div>
        <Select
          value={String(slaTarget)}
          onValueChange={(v) => onSlaTargetChange(Number(v))}
        >
          <SelectTrigger
            size='sm'
            aria-label='SLA target'
            className='h-8 w-20 rounded-full text-xs'
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SLA_TARGET_OPTIONS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </PopoverContent>
  </Popover>
);

/** Page title and current run on the left; sim clock and settings on the right. */
export const TopBar = ({
  runs,
  selectedRunId,
  onSelectRun,
  connection,
  lastUpdateAt,
  clockMs,
  ...settings
}: TopBarProps) => (
  <header className='flex shrink-0 flex-col gap-3'>
    {/* Phones: the sidebar is hidden, so brand, status and run picker live here. */}
    <div className='flex items-center justify-between gap-3 lg:hidden'>
      <Logo />
      <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
    </div>
    <div className='lg:hidden'>
      <Select value={selectedRunId ?? undefined} onValueChange={onSelectRun}>
        <SelectTrigger
          aria-label='Run'
          className='bg-card h-11 w-full rounded-[12px] text-xs'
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
    </div>

    <div className='flex items-center justify-between gap-4'>
      <div className='min-w-0'>
        <h1 className='text-xl font-semibold tracking-tight'>
          Live operations
        </h1>
        <p className='text-muted-foreground truncate text-xs'>
          {selectedRunId ? `Run ${selectedRunId}` : 'No run selected'}
        </p>
      </div>
      <div className='flex shrink-0 items-center gap-3'>
        <div
          className='bg-card shadow-card inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs'
          title='Simulated time: the latest event time seen in this run'
        >
          <Clock className='text-primary size-3.5' aria-hidden />
          <span className='sr-only'>Simulated time</span>
          <span className='font-semibold tabular-nums'>
            {formatClock(clockMs)}
          </span>
          <span className='text-muted-foreground'>sim</span>
        </div>
        <SettingsButton {...settings} />
      </div>
    </div>
  </header>
);
