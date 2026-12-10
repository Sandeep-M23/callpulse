'use client';

import { Radio, Search } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/utils/helpers/format';

interface SidebarProps {
  runs: RunSummary[];
  runQuery: string;
  onRunQueryChange: (value: string) => void;
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
}

/** Logo, run search, the run list as navigation, and live status at the bottom. */
export const Sidebar = ({
  runs,
  runQuery,
  onRunQueryChange,
  selectedRunId,
  onSelectRun,
  connection,
  lastUpdateAt,
}: SidebarProps) => {
  const now = useNow(5_000);
  const visible = runs.filter((run) =>
    run.runId.toLowerCase().includes(runQuery.toLowerCase())
  );

  return (
    <aside className='bg-card shadow-card sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[260px] shrink-0 flex-col gap-6 rounded-[20px] px-5 py-7 lg:flex'>
      <Logo className='px-1' />

      <label className='border-input focus-within:ring-ring flex items-center gap-2.5 rounded-[12px] border px-3.5 py-3 focus-within:ring-2'>
        <Search className='text-muted-foreground size-4' aria-hidden />
        <span className='sr-only'>Search runs</span>
        <input
          value={runQuery}
          onChange={(event) => onRunQueryChange(event.target.value)}
          placeholder='Search runs here....'
          className='placeholder:text-status-neutral w-full bg-transparent text-xs font-medium outline-none'
        />
      </label>

      <nav aria-label='Runs' className='flex min-h-0 flex-1 flex-col gap-2'>
        <h2 className='text-label-foreground px-1 text-sm font-semibold tracking-wide uppercase'>
          Runs{' '}
          <span className='text-muted-foreground ml-1 font-normal'>
            {runs.length}
          </span>
        </h2>
        <ul className='-mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2'>
          {visible.map((run) => {
            const isActive = run.runId === selectedRunId;
            return (
              <li key={run.runId}>
                <button
                  type='button'
                  onClick={() => onSelectRun(run.runId)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'focus-visible:ring-ring flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-2',
                    isActive ? 'bg-secondary' : 'hover:bg-muted'
                  )}
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-primary/15 text-primary'
                    )}
                  >
                    <Radio className='size-3.5' aria-hidden />
                  </span>
                  <span className='min-w-0'>
                    <span
                      className={cn(
                        'block truncate text-[13px] font-medium',
                        isActive && 'text-primary'
                      )}
                    >
                      {run.runId}
                    </span>
                    <span className='text-muted-foreground block text-[10px] tabular-nums'>
                      {run.eventCount} events
                      {now ? ` · ${timeAgo(run.lastEventAt, now)}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className='text-muted-foreground px-2 py-2 text-xs'>
              {runs.length ? 'No runs match your search.' : 'No runs yet.'}
            </li>
          )}
        </ul>
      </nav>

      <ConnectionStatus
        state={connection}
        lastUpdateAt={lastUpdateAt}
        className='w-full'
      />
    </aside>
  );
};
