'use client';

import { SlaState } from '@/@types/components/block/dashboard.types';
import { useLiveRun } from '@/hooks/useLiveRun';
import { useSelectedRun } from '@/hooks/useSelectedRun';
import { slaThresholdAtom } from '@/store/atoms/dashboard';
import { API_BASE_URL, SIMULATOR_COMMAND } from '@/utils/constants/api';
import { formatPercent } from '@/utils/helpers/format';
import { slaStateOf } from '@/utils/helpers/sla';
import { cn } from 'cn';
import { useAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AgentsPanel } from './widgets/agents/agentsPanel';
import { DashboardSkeleton } from './widgets/states/dashboardSkeleton';
import { StateCard } from './widgets/states/stateCard';
import { QueueActivityChart } from './widgets/activityChart/queueActivityChart';
import { QueuePanel } from './widgets/queue/queuePanel';
import { RecentCalls } from './widgets/recentCalls/recentCalls';
import { ServiceLevelBar } from './widgets/metrics/serviceLevelBar';
import { Sidebar } from './widgets/sidebar/sidebar';
import { StatCards } from './widgets/metrics/statCards';
import { TopBar } from './widgets/topBar/topBar';

// Whole dashboard: run sidebar, top bar, metrics and live panels for the selected run.
export const Dashboard = () => {
  const [runQuery, setRunQuery] = useState('');
  const [slaTarget, setSlaTarget] = useAtom(slaThresholdAtom);

  const {
    runs,
    runsLoading,
    runsError,
    selectedRunId,
    selectRun,
    followLatest,
    setFollowLatest,
  } = useSelectedRun();

  const { snapshot, isLoading, isSwitching, error, connection, lastUpdateAt } =
    useLiveRun(selectedRunId);

  const lastSla = useRef<{ runId: string; state: SlaState } | null>(null);

  const slaState = slaStateOf(snapshot?.stats, slaTarget);

  useEffect(() => {
    if (!snapshot) return;
    const previous = lastSla.current;
    lastSla.current = { runId: snapshot.runId, state: slaState };

    if (previous?.runId !== snapshot.runId) {
      toast.dismiss();
      return;
    }
    if (previous.state !== 'below_target' && slaState === 'below_target') {
      toast.warning('Service level below target', {
        description: `Only ${formatPercent(snapshot.stats.sla_percent)} of handled calls were answered within 20 seconds. The target is ${slaTarget}%.`,
      });
    }
  }, [slaState, snapshot, slaTarget]);

  const noRuns = !runsLoading && !runsError && runs.length === 0;

  return (
    <div className='mx-auto flex min-h-screen w-full max-w-[1600px] items-start gap-6 p-4 sm:p-6'>
      <Sidebar
        runs={runs}
        runQuery={runQuery}
        onRunQueryChange={setRunQuery}
        selectedRunId={selectedRunId}
        onSelectRun={selectRun}
      />

      <div className='flex min-w-0 flex-1 flex-col gap-6 self-stretch'>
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
          startMs={snapshot?.timeline[0]?.atMs ?? null}
          health={snapshot ?? null}
        />

        {runsError && !snapshot && (
          <StateCard
            variant='error'
            title='Cannot reach the server'
            description='The dashboard could not load runs from the API. It keeps trying in the background and picks up as soon as the server answers.'
            footer={`Retrying ${API_BASE_URL}`}
          />
        )}

        {noRuns && (
          <StateCard
            variant='empty'
            title='Waiting for the first run'
            description='No call events have arrived yet. Start the simulator; this page picks the run up as soon as the first event lands.'
            footer={SIMULATOR_COMMAND}
          />
        )}

        {selectedRunId && isLoading && <DashboardSkeleton />}

        {error && !snapshot && (
          <StateCard
            variant='error'
            title='Could not load this run'
            description='The snapshot for this run failed to load. It keeps trying automatically and fills in as soon as it arrives.'
            footer={`Retrying run ${selectedRunId}`}
          />
        )}

        {snapshot && (
          <main
            aria-busy={isSwitching}
            className={cn(
              'flex flex-col gap-6 transition-opacity duration-200',
              isSwitching && 'pointer-events-none opacity-60'
            )}
          >
            <ServiceLevelBar
              key={`sla-${snapshot.runId}`}
              snapshot={snapshot}
              slaTarget={slaTarget}
              slaState={slaState}
            />
            <StatCards key={`stats-${snapshot.runId}`} snapshot={snapshot} />

            <div className='grid gap-6 xl:grid-cols-3'>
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
            </div>
          </main>
        )}
      </div>
    </div>
  );
};
