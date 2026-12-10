'use client';

import { useState } from 'react';
import { Headset, Radio, Search } from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/utils/helpers/format';

interface SidebarProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
}

export const BrandMark = () => (
  <div className='flex items-center gap-2'>
    <span className='grid size-8 place-items-center rounded-lg bg-gradient-to-b from-[#37abff] to-[#1a68ff] text-white shadow-[inset_0_1px_1px_#ffffff99]'>
      <Headset className='size-4' aria-hidden />
    </span>
    <span className='text-2xl font-semibold tracking-tight'>CallPulse</span>
  </div>
);

/** Template sidebar: brand, search, and the run list as navigation. */
export const Sidebar = ({
  runs,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  connection,
  lastUpdateAt,
}: SidebarProps) => {
  const now = useNow(5_000);
  const [query, setQuery] = useState('');
  const visible = runs.filter((run) =>
    run.runId.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <aside className='bg-card sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[280px] shrink-0 flex-col gap-4 rounded-2xl px-6 py-8 lg:flex'>
      <div className='flex justify-center pb-2'>
        <BrandMark />
      </div>

      <label className='bg-surface-raised flex h-9 items-center gap-1.5 rounded-full px-4 shadow-[0_1px_3px_#0508114d]'>
        <Search className='text-subtle-foreground size-3' aria-hidden />
        <span className='sr-only'>Search runs</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Search runs...'
          className='placeholder:text-subtle-foreground w-full bg-transparent text-xs outline-none'
        />
      </label>

      <nav
        aria-label='Runs'
        className='bg-surface-raised flex min-h-0 flex-1 flex-col gap-3 rounded-2xl p-4 shadow-[0_1px_3px_#0508114d]'
      >
        <div className='flex items-center gap-1.5 text-xs font-medium'>
          <Radio className='size-3.5' aria-hidden />
          Runs
          <span className='text-muted-foreground ml-auto tabular-nums'>
            {runs.length}
          </span>
        </div>
        <ul className='-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1'>
          {visible.map((run) => {
            const active = run.runId === selectedRunId;
            return (
              <li key={run.runId}>
                <button
                  type='button'
                  onClick={() => onSelectRun(run.runId)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'focus-visible:ring-ring flex w-full items-start gap-2 rounded-lg px-2 py-2.5 text-left outline-none focus-visible:ring-2',
                    active ? 'bg-card' : 'hover:bg-card/50'
                  )}
                >
                  <span
                    className={cn(
                      'mt-1.5 size-1 shrink-0 rounded-full',
                      active ? 'bg-primary' : 'bg-transparent'
                    )}
                    aria-hidden
                  />
                  <span className='min-w-0'>
                    <span
                      className={cn(
                        'block truncate text-xs font-medium',
                        active ? 'text-foreground' : 'text-subtle-foreground'
                      )}
                    >
                      {run.runId}
                    </span>
                    <span className='text-muted-foreground block text-[11px] tabular-nums'>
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
              {runs.length ? 'No runs match.' : 'No runs yet.'}
            </li>
          )}
        </ul>
      </nav>

      <div className='flex items-center justify-between gap-2 px-1'>
        <Label
          htmlFor='follow-latest'
          className='text-subtle-foreground text-xs font-normal'
        >
          Follow latest run
        </Label>
        <Switch
          id='follow-latest'
          checked={followLatest}
          onCheckedChange={onFollowLatestChange}
        />
      </div>

      <div className='border-border flex items-center justify-between gap-2 border-t pt-4'>
        <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
        <ThemeToggle />
      </div>
    </aside>
  );
};
