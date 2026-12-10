'use client';

import { Radio, Settings, Target } from 'lucide-react';
import { RunSnapshot, RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import { PopoverHeading, PopoverRow } from '@/components/shared/popover-row';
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
import { SLA_TARGET_OPTIONS } from './sla';
import { HealthButton } from './system-health';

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
  health: Pick<RunSnapshot, 'delivery' | 'pipeline'> | null;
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
        className='bg-primary text-primary-foreground focus-visible:ring-ring grid size-10 shrink-0 place-items-center rounded-full outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-offset-2'
      >
        <Settings className='size-4' aria-hidden />
      </button>
    </PopoverTrigger>
    <PopoverContent align='end' className='w-80 space-y-4 rounded-[14px] p-4'>
      <PopoverHeading title='Settings' />
      <PopoverRow
        icon={Radio}
        tone='progress'
        label={<label htmlFor='follow-latest'>Follow latest run</label>}
        hint='Switch to new runs as they start'
      >
        <Switch
          id='follow-latest'
          checked={followLatest}
          onCheckedChange={onFollowLatestChange}
        />
      </PopoverRow>
      <PopoverRow
        icon={Target}
        tone='good'
        label='SLA target'
        hint='Alert below this service level'
      >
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
      </PopoverRow>
    </PopoverContent>
  </Popover>
);

/** Title and highlighted run on the left; live status + sim clock, health and settings on the right. */
export const TopBar = ({
  runs,
  selectedRunId,
  onSelectRun,
  connection,
  lastUpdateAt,
  clockMs,
  health,
  ...settings
}: TopBarProps) => (
  <header className='flex shrink-0 flex-col gap-3'>
    {/* Phones: the sidebar is hidden, so brand and the run picker live here. */}
    <div className='flex items-center justify-between gap-3 lg:hidden'>
      <Logo />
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

    <div className='flex flex-wrap items-center justify-between gap-3'>
      <div className='min-w-0'>
        <h1 className='truncate text-lg font-semibold tracking-tight sm:text-2xl'>
          Live operations
        </h1>
        <p className='text-muted-foreground mt-1 hidden items-center gap-2 text-sm sm:flex'>
          Run
          {selectedRunId ? (
            <span className='bg-secondary text-primary-text border-primary/20 truncate rounded-md border px-2 py-0.5 font-mono text-xs font-semibold'>
              {selectedRunId}
            </span>
          ) : (
            'none selected'
          )}
        </p>
      </div>
      <div className='flex shrink-0 items-center gap-2.5'>
        <ConnectionStatus
          state={connection}
          lastUpdateAt={lastUpdateAt}
          clockMs={clockMs}
        />
        {health && (
          <HealthButton delivery={health.delivery} pipeline={health.pipeline} />
        )}
        <SettingsButton {...settings} />
      </div>
    </div>
  </header>
);
