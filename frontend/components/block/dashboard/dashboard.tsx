'use client';

import { useEffect, useRef } from 'react';
import { useAtom } from 'jotai';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { formatPercent } from '@/utils/helpers/format';
import { AgentsDonut } from './agents-donut';
import { AgentsTable } from './agents-table';
import { EmptyState } from './empty-state';
import {
  OverviewCard,
  SLA_MIN_RESOLVED_CALLS,
  SlaState,
} from './overview-card';
import { QueueActivityChart } from './queue-activity-chart';
import { QueuePanel } from './queue-panel';
import { RecentCalls } from './recent-calls';
import { Sidebar } from './sidebar';
import { SlaBanner } from './sla-banner';
import { SystemHealth } from './system-health';
import { TopBar } from './top-bar';

export const DashboardSkeleton = () => (
  <div className='space-y-5' aria-busy aria-label='Loading run'>
    <Skeleton className='h-56 rounded-2xl' />
    <div className='grid gap-5 xl:grid-cols-3'>
      <Skeleton className='h-96 rounded-2xl xl:col-span-2' />
      <Skeleton className='h-96 rounded-2xl' />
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
  const runControls = {
    runs,
    selectedRunId,
    onSelectRun: selectRun,
    followLatest,
    onFollowLatestChange: setFollowLatest,
    connection,
    lastUpdateAt,
  };

  return (
    <div className='mx-auto flex w-full max-w-[1480px] gap-6 p-4 sm:p-5'>
      <Sidebar {...runControls} />

      <div className='flex min-w-0 flex-1 flex-col gap-5'>
        <TopBar {...runControls} clockMs={snapshot?.clockMs ?? null} />

        {runsError && !snapshot && (
          <p className='bg-card ring-status-critical/40 rounded-2xl px-5 py-4 text-sm ring-1'>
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
            <OverviewCard
              snapshot={snapshot}
              slaTarget={slaTarget}
              slaState={slaState}
              onSlaTargetChange={setSlaTarget}
            />
            <div className='grid gap-5 xl:grid-cols-3'>
              <div className='min-w-0 xl:col-span-2 [&>section]:h-full'>
                <QueueActivityChart snapshot={snapshot} />
              </div>
              <AgentsDonut agents={snapshot.agents} />
            </div>
            <div className='grid gap-5 xl:grid-cols-3'>
              <QueuePanel
                runId={snapshot.runId}
                calls={snapshot.waiting}
                clockMs={snapshot.clockMs}
              />
              <div className='min-w-0 xl:col-span-2 [&>section]:h-full'>
                <RecentCalls runId={snapshot.runId} calls={snapshot.recent} />
              </div>
            </div>
            <AgentsTable
              runId={snapshot.runId}
              agents={snapshot.agents}
              clockMs={snapshot.clockMs}
            />
            <SystemHealth
              delivery={snapshot.delivery}
              pipeline={snapshot.pipeline}
            />
          </>
        )}
      </div>
    </div>
  );
};
