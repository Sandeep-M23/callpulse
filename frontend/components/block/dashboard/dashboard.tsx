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
import { DashboardHeader } from './dashboard-header';
import { DeliveryHealth } from './delivery-health';
import { EmptyState } from './empty-state';
import { RecentCalls } from './recent-calls';
import { SLA_MIN_RESOLVED_CALLS, SlaAlert } from './sla-alert';
import { StatsTiles } from './stats-tiles';
import { WaitingCalls } from './waiting-calls';

const LoadingState = () => (
  <div className='space-y-4' aria-busy>
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7'>
      {Array.from({ length: 7 }, (_, i) => (
        <Skeleton key={i} className='h-24' />
      ))}
    </div>
    <div className='grid gap-4 lg:grid-cols-2'>
      <Skeleton className='h-64' />
      <Skeleton className='h-64' />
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
  const [slaThreshold, setSlaThreshold] = useAtom(slaThresholdAtom);

  const stats = snapshot?.stats;
  const resolved = stats ? stats.answered + stats.abandoned : 0;
  const slaBreached =
    Boolean(stats) &&
    resolved >= SLA_MIN_RESOLVED_CALLS &&
    stats!.sla_percent < slaThreshold;

  // Toast once when a run crosses below target, not on every update.
  const breachedRun = useRef<string | null>(null);
  useEffect(() => {
    if (!snapshot) return;
    if (slaBreached && breachedRun.current !== snapshot.runId) {
      breachedRun.current = snapshot.runId;
      toast.warning('Service level below target', {
        description: `${formatPercent(snapshot.stats.sla_percent)} answered within 20s (target ${slaThreshold}%).`,
      });
    } else if (!slaBreached && breachedRun.current === snapshot.runId) {
      breachedRun.current = null;
    }
  }, [slaBreached, snapshot, slaThreshold]);

  const noRuns = !runsLoading && !runsError && runs.length === 0;

  return (
    <div className='mx-auto flex w-full max-w-7xl flex-col gap-6'>
      <DashboardHeader
        runs={runs}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
        followLatest={followLatest}
        onFollowLatestChange={setFollowLatest}
        connection={connection}
        lastUpdateAt={lastUpdateAt}
        clockMs={snapshot?.clockMs ?? null}
      />

      {runsError && !snapshot && (
        <p className='border-destructive/40 text-destructive rounded-md border p-4 text-sm'>
          Cannot reach the API. Retrying in the background.
        </p>
      )}
      {noRuns && <EmptyState />}
      {selectedRunId && isLoading && <LoadingState />}
      {error && !snapshot && (
        <p className='text-destructive text-sm'>
          Could not load this run. Retrying.
        </p>
      )}

      {snapshot && stats && (
        <>
          <SlaAlert
            breached={slaBreached}
            slaPercent={stats.sla_percent}
            threshold={slaThreshold}
            onThresholdChange={setSlaThreshold}
          />
          <StatsTiles
            stats={stats}
            slaThreshold={slaThreshold}
            slaBreached={slaBreached}
          />
          <div className='grid gap-4 lg:grid-cols-2'>
            <WaitingCalls
              runId={snapshot.runId}
              calls={snapshot.waiting}
              clockMs={snapshot.clockMs}
            />
            <AgentsPanel
              runId={snapshot.runId}
              agents={snapshot.agents}
              clockMs={snapshot.clockMs}
            />
          </div>
          <RecentCalls runId={snapshot.runId} calls={snapshot.recent} />
          <DeliveryHealth
            delivery={snapshot.delivery}
            pipeline={snapshot.pipeline}
          />
        </>
      )}
    </div>
  );
};
