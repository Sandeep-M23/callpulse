'use client';

import { QueuePanelProps } from '@/@types/components/block/dashboard.types';
import { EmptyNotice } from '@/components/shared/emptyNotice/emptyNotice';
import { Panel } from '@/components/shared/panel/panel';
import { FilterSelect } from '@/components/shared/select/filterSelect';
import { ALL_QUEUES, QUEUE_LEGEND } from '@/utils/constants/queue';
import {
  countInQueue,
  queueLabel,
  queueNames,
  queueOf,
} from '@/utils/helpers/queue';
import { CircleCheckBig, Layers } from 'lucide-react';
import { useState } from 'react';
import { QueueRow } from './queueRow';

// Callers on hold, longest first, filterable by queue.
export const QueuePanel = ({
  runId,
  calls,
  agents,
  clockMs,
  className,
}: QueuePanelProps) => {
  const agentNames = new Map(agents.map((a) => [a.agentId, a.name]));
  const [queue, setQueue] = useState<string>(ALL_QUEUES);
  const names = queueNames(calls);
  const active =
    queue === ALL_QUEUES || names.includes(queue) ? queue : ALL_QUEUES;
  const visible =
    active === ALL_QUEUES ? calls : calls.filter((c) => queueOf(c) === active);

  return (
    <Panel
      title='Waiting queue'
      description='Callers on hold, longest wait first'
      info={{
        title: 'Waiting queue',
        summary:
          'Everyone on hold right now, with their phone number and the queue they called.',
        items: QUEUE_LEGEND,
      }}
      className={className}
      scroll
      action={
        names.length > 1 && (
          <FilterSelect
            label='Filter by queue'
            caption='Queue'
            icon={Layers}
            value={active}
            defaultValue={ALL_QUEUES}
            onChange={setQueue}
            options={[
              { value: ALL_QUEUES, label: 'All', count: calls.length },
              ...names.map((name) => ({
                value: name,
                label: queueLabel(name),
                count: countInQueue(calls, name),
              })),
            ]}
          />
        )
      }
    >
      {visible.length === 0 ? (
        <EmptyNotice
          icon={CircleCheckBig}
          title='Nobody is waiting'
          description='Every caller has been answered. New callers on hold will appear here.'
        />
      ) : (
        <ul className='divide-border divide-y'>
          {visible.map((call) => (
            <QueueRow
              key={call.callId}
              call={call}
              runId={runId}
              clockMs={clockMs}
              agentNames={agentNames}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
};
