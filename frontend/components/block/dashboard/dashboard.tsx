'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { formatPercent } from '@/utils/helpers/format';
import { useAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AgentsPanel } from './agents-panel';
import { EmptyState } from './empty-state';
import { ServiceLevelBar, StatCards } from './kpi-row';
import { QueueActivityChart } from './queue-activity-chart';
import { QueuePanel } from './queue-panel';
import { RecentCalls } from './recent-calls';
import { Sidebar } from './sidebar';
import { slaStateOf } from './sla';
import { TopBar } from './top-bar';

export const DashboardSkeleton = () => (
  <div className='flex flex-col gap-6' aria-busy aria-label='Loading run'>
    <div className='grid grid-cols-2 gap-4 xl:grid-cols-4'>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className='h-[76px] rounded-[16px]' />
      ))}
    </div>
    <Skeleton className='h-[440px] rounded-[20px]' />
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
    // Long lists scroll inside fixed-height cards so rows stay aligned.
    <div className='mx-auto flex w-full max-w-[1600px] items-start gap-6 p-4 sm:p-6'>
      <Sidebar
        runs={runs}
        runQuery={runQuery}
        onRunQueryChange={setRunQuery}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
      />

      <div className='flex min-w-0 flex-1 flex-col gap-6'>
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
          health={snapshot ?? null}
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
          <main className='flex flex-col gap-6'>
            <ServiceLevelBar
              snapshot={snapshot}
              slaTarget={slaTarget}
              slaState={slaState}
            />
            <StatCards snapshot={snapshot} />

            {/* xl+: two-thirds / one-third rows with matched heights; lists scroll inside. */}
            <div className='grid gap-6 xl:grid-cols-3'>
              <QueueActivityChart
                snapshot={snapshot}
                className='h-[400px] xl:col-span-2 xl:h-[440px]'
              />
              <QueuePanel
                runId={snapshot.runId}
                calls={snapshot.waiting}
                agents={snapshot.agents}
                clockMs={snapshot.clockMs}
                className='max-h-[440px] xl:h-[440px]'
              />
              <RecentCalls
                runId={snapshot.runId}
                calls={snapshot.recent}
                agents={snapshot.agents}
                className='max-h-[480px] xl:col-span-2 xl:h-[480px]'
              />
              <AgentsPanel
                runId={snapshot.runId}
                agents={snapshot.agents}
                clockMs={snapshot.clockMs}
                className='max-h-[480px] xl:h-[480px]'
              />
            </div>
          </main>
        )}
      </div>
    </div>
  );
};
