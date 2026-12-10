'use client';

import { useEffect, useRef } from 'react';
import { useAtom } from 'jotai';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { formatPercent } from '@/utils/helpers/format';
import { AgentsPanel } from './agents-panel';
import { AppHeader } from './app-header';
import { CallStateBar } from './call-state-bar';
import { EmptyState } from './empty-state';
import { KpiCards, SLA_MIN_RESOLVED_CALLS, SlaState } from './kpi-cards';
import { QueueActivityChart } from './queue-activity-chart';
import { QueuePanel } from './queue-panel';
import { RecentCalls } from './recent-calls';
import { SlaBanner } from './sla-banner';
import { SystemHealth } from './system-health';

export const DashboardSkeleton = () => (
  <div className='space-y-6' aria-busy aria-label='Loading run'>
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className='h-36 rounded-xl' />
      ))}
    </div>
    <Skeleton className='h-32 rounded-xl' />
    <div className='grid gap-6 lg:grid-cols-3'>
      <Skeleton className='h-80 rounded-xl lg:col-span-2' />
      <Skeleton className='h-80 rounded-xl' />
    </div>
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
    <>
      <AppHeader
        runs={runs}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
        followLatest={followLatest}
        onFollowLatestChange={setFollowLatest}
        connection={connection}
        lastUpdateAt={lastUpdateAt}
        clockMs={snapshot?.clockMs ?? null}
      />

      <main className='mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 sm:px-6'>
        {runsError && !snapshot && (
          <p className='border-status-critical/40 bg-status-critical/5 rounded-xl border px-5 py-3 text-sm'>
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
            {slaState === 'below_target' && (
              <SlaBanner slaPercent={stats.sla_percent} target={slaTarget} />
            )}
            <KpiCards
              snapshot={snapshot}
              slaTarget={slaTarget}
              slaState={slaState}
              onSlaTargetChange={setSlaTarget}
            />
            <CallStateBar stats={stats} />
            <div className='grid gap-6 lg:grid-cols-3'>
              <div className='lg:col-span-2 [&>section]:h-full'>
                <QueueActivityChart timeline={snapshot.timeline} />
              </div>
              <QueuePanel
                runId={snapshot.runId}
                calls={snapshot.waiting}
                clockMs={snapshot.clockMs}
              />
            </div>
            <div className='grid gap-6 lg:grid-cols-3'>
              <div className='min-w-0 lg:col-span-2 [&>section]:h-full'>
                <RecentCalls runId={snapshot.runId} calls={snapshot.recent} />
              </div>
              <AgentsPanel
                runId={snapshot.runId}
                agents={snapshot.agents}
                clockMs={snapshot.clockMs}
              />
            </div>
            <SystemHealth
              delivery={snapshot.delivery}
              pipeline={snapshot.pipeline}
            />
          </>
        )}
      </main>
    </>
  );
};
