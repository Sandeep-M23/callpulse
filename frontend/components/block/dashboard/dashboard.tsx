'use client';

import { useEffect, useRef, useState } from 'react';
import { useAtom } from 'jotai';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { formatPercent } from '@/utils/helpers/format';
import { AgentsPanel } from './agents-panel';
import { EmptyState } from './empty-state';
import { KpiRow } from './kpi-row';
import { QueueActivityChart } from './queue-activity-chart';
import { QueuePanel } from './queue-panel';
import { RecentCalls } from './recent-calls';
import { Sidebar } from './sidebar';
import { slaStateOf } from './sla';
import { SystemHealth } from './system-health';
import { TopBar } from './top-bar';

export const DashboardSkeleton = () => (
  <div
    className='flex min-h-0 flex-1 flex-col gap-4'
    aria-busy
    aria-label='Loading run'
  >
    <div className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5'>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className='h-[104px] rounded-[20px]' />
      ))}
    </div>
    <Skeleton className='min-h-80 flex-1 rounded-[20px]' />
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
  const slaState = slaStateOf(snapshot?.stats, slaTarget);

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
    // Desktop: exactly one screen; long lists scroll inside their own cards.
    <div className='mx-auto flex w-full max-w-[1680px] gap-5 p-4 sm:p-5 xl:h-screen xl:overflow-hidden'>
      <Sidebar
        runs={runs}
        runQuery={runQuery}
        onRunQueryChange={setRunQuery}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
        connection={connection}
        lastUpdateAt={lastUpdateAt}
      />

      <div className='flex min-h-0 min-w-0 flex-1 flex-col gap-4'>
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
        />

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

        {snapshot && (
          <main className='flex min-h-0 flex-1 flex-col gap-4'>
            <KpiRow
              snapshot={snapshot}
              slaTarget={slaTarget}
              slaState={slaState}
            />

            {/*
              xl+: chart | queue | agents (agents spans both rows)
                   recent calls (chart + queue width) | agents
            */}
            <div className='grid min-h-0 flex-1 gap-4 md:grid-cols-2 xl:grid-cols-12 xl:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)]'>
              <QueueActivityChart
                snapshot={snapshot}
                className='min-h-80 md:col-span-2 xl:col-span-6 xl:min-h-0'
              />
              <QueuePanel
                runId={snapshot.runId}
                calls={snapshot.waiting}
                clockMs={snapshot.clockMs}
                className='max-h-96 xl:col-span-3 xl:max-h-none'
              />
              <AgentsPanel
                runId={snapshot.runId}
                agents={snapshot.agents}
                clockMs={snapshot.clockMs}
                className='max-h-[32rem] xl:col-span-3 xl:row-span-2 xl:max-h-none'
              />
              <RecentCalls
                runId={snapshot.runId}
                calls={snapshot.recent}
                className='max-h-96 md:col-span-2 xl:col-span-9 xl:max-h-none'
              />
            </div>

            <SystemHealth
              delivery={snapshot.delivery}
              pipeline={snapshot.pipeline}
            />
          </main>
        )}
      </div>
    </div>
  );
};
