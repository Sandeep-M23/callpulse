'use client';

import { useEffect, useRef, useState } from 'react';
import { useAtom } from 'jotai';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { formatPercent } from '@/utils/helpers/format';
import { AgentsColumn } from './agents-column';
import { EmptyState } from './empty-state';
import { HeroCard, SLA_MIN_RESOLVED_CALLS, SlaState } from './hero-card';
import { QueueActivityChart } from './queue-activity-chart';
import { QueuePanel } from './queue-panel';
import { RecentCalls } from './recent-calls';
import { Sidebar } from './sidebar';
import { StatCards } from './stat-cards';
import { SystemHealth } from './system-health';
import { TopBar } from './top-bar';

export const DashboardSkeleton = () => (
  <div className='space-y-5' aria-busy aria-label='Loading run'>
    <Skeleton className='h-44 rounded-[20px]' />
    <div className='grid gap-3 sm:grid-cols-2 2xl:grid-cols-4'>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className='h-16 rounded-xl' />
      ))}
    </div>
    <Skeleton className='h-96 rounded-[20px]' />
  </div>
);

export const Dashboard = () => {
  const {
    runs,
    runsLoading,
    runsError,
    selectedRunId,
    selectRun,
    followLatest,
    setFollowLatest,
  } = useSelectedRun();
  const { snapshot, isLoading, error, connection, lastUpdateAt } =
    useLiveRun(selectedRunId);
  const [slaTarget, setSlaTarget] = useAtom(slaThresholdAtom);
  const [runQuery, setRunQuery] = useState('');

  const stats = snapshot?.stats;
  const resolved = stats ? stats.answered + stats.abandoned : 0;
  const slaState: SlaState =
    !stats || resolved < SLA_MIN_RESOLVED_CALLS
      ? 'insufficient'
      : stats.sla_percent < slaTarget
        ? 'below_target'
        : 'on_target';

  // Toast once when a run drops below target, not on every update.
  const breachedRun = useRef<string | null>(null);
  useEffect(() => {
    if (!snapshot) return;
    if (slaState === 'below_target' && breachedRun.current !== snapshot.runId) {
      breachedRun.current = snapshot.runId;
      toast.warning('Service level below target', {
        description: `${formatPercent(snapshot.stats.sla_percent)} answered within 20s (target ${slaTarget}%).`,
      });
    } else if (
      slaState !== 'below_target' &&
      breachedRun.current === snapshot.runId
    ) {
      breachedRun.current = null;
    }
  }, [slaState, snapshot, slaTarget]);

  const noRuns = !runsLoading && !runsError && runs.length === 0;

  return (
    <div className='mx-auto flex w-full max-w-[1600px] gap-6 p-4 sm:p-5'>
      <Sidebar
        runs={runs}
        runQuery={runQuery}
        onRunQueryChange={setRunQuery}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
        connection={connection}
        lastUpdateAt={lastUpdateAt}
      />

      <div className='flex min-w-0 flex-1 flex-col gap-6 lg:-mt-5'>
        <TopBar
          runs={runs}
          selectedRunId={selectedRunId}
          onSelectRun={selectRun}
          followLatest={followLatest}
          onFollowLatestChange={setFollowLatest}
          slaTarget={slaTarget}
          onSlaTargetChange={setSlaTarget}
          connection={connection}
          lastUpdateAt={lastUpdateAt}
          clockMs={snapshot?.clockMs ?? null}
          hasSnapshot={Boolean(snapshot)}
        />

        <div className='flex min-w-0 flex-col gap-6 xl:flex-row xl:items-start'>
          <main className='flex min-w-0 flex-1 flex-col gap-6'>
            {runsError && !snapshot && (
              <p className='bg-status-critical/10 text-status-critical-text rounded-xl px-5 py-4 text-sm'>
                Cannot reach the API. Retrying in the background.
              </p>
            )}
            {noRuns && <EmptyState />}
            {selectedRunId && isLoading && <DashboardSkeleton />}
            {error && !snapshot && (
              <p className='text-muted-foreground text-sm'>
                Could not load this run. Retrying.
              </p>
            )}

            {snapshot && stats && (
              <>
                <HeroCard
                  snapshot={snapshot}
                  slaTarget={slaTarget}
                  slaState={slaState}
                />
                <StatCards stats={stats} />
                <QueueActivityChart snapshot={snapshot} />
                <div className='grid gap-6 2xl:grid-cols-5'>
                  <div className='min-w-0 2xl:col-span-2 [&>section]:h-full'>
                    <QueuePanel
                      runId={snapshot.runId}
                      calls={snapshot.waiting}
                      clockMs={snapshot.clockMs}
                    />
                  </div>
                  <div className='min-w-0 2xl:col-span-3 [&>section]:h-full'>
                    <RecentCalls
                      runId={snapshot.runId}
                      calls={snapshot.recent}
                    />
                  </div>
                </div>
                <SystemHealth
                  delivery={snapshot.delivery}
                  pipeline={snapshot.pipeline}
                />
              </>
            )}
          </main>

          {snapshot && (
            <div className='xl:w-[300px] xl:shrink-0'>
              <div className='xl:sticky xl:top-28'>
                <AgentsColumn
                  runId={snapshot.runId}
                  agents={snapshot.agents}
                  clockMs={snapshot.clockMs}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
