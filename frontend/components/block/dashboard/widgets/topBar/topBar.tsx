'use client';

import { TopBarProps } from '@/@types/components/block/dashboard.types';
import { ConnectionStatus } from '@/components/shared/connectionStatus/connectionStatus';
import { Logo } from '@/components/shared/logo/logo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AssistantButton } from '../assistant/assistantButton';
import { SettingsButton } from './settingsButton';
import { HealthButton } from './systemHealth';

// Page header: mobile run picker, title, connection status, health and settings.
export const TopBar = ({
  runs,
  selectedRunId,
  onSelectRun,
  connection,
  lastUpdateAt,
  clockMs,
  startMs,
  health,
  ...settings
}: TopBarProps) => (
  <header className='flex shrink-0 flex-col gap-3'>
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
          Call centre overview
        </h1>
        <p className='text-muted-foreground mt-1 hidden items-center gap-2 text-sm sm:flex'>
          {selectedRunId ? (
            <>
              Live view of run
              <span className='bg-secondary text-primary-text border-primary/20 truncate rounded-md border px-2 py-0.5 font-mono text-xs font-semibold'>
                {selectedRunId}
              </span>
            </>
          ) : runs.length ? (
            'Pick a run to see it live'
          ) : (
            'Waiting for the first run to start'
          )}
        </p>
      </div>
      <div className='flex shrink-0 items-center gap-2.5'>
        <ConnectionStatus
          state={connection}
          lastUpdateAt={lastUpdateAt}
          clockMs={clockMs}
          startMs={startMs}
        />
        {health && (
          <HealthButton delivery={health.delivery} pipeline={health.pipeline} />
        )}
        <AssistantButton runId={selectedRunId} />
        <SettingsButton {...settings} />
      </div>
    </div>
  </header>
);
