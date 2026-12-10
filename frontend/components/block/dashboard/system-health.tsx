import { Activity, Inbox } from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

interface MetricProps {
  label: string;
  value: string | number;
  /** Highlight as needing attention. */
  attention?: boolean;
}

const Metric = ({ label, value, attention }: MetricProps) => (
  <div className='flex items-baseline gap-1.5'>
    <span className='text-muted-foreground'>{label}</span>
    <span
      className={cn(
        'font-medium tabular-nums',
        attention && 'text-status-warning'
      )}
    >
      {attention && <span className='sr-only'>Needs attention: </span>}
      {value}
    </span>
  </div>
);

interface SystemHealthProps {
  delivery: RunSnapshot['delivery'];
  pipeline: RunSnapshot['pipeline'];
}

/** What the vendor sent and how far event processing is behind. */
export const SystemHealth = ({ delivery, pipeline }: SystemHealthProps) => (
  <footer
    aria-label='System health'
    className='bg-surface-subtle grid gap-3 rounded-xl border px-5 py-3 text-xs md:grid-cols-[auto_1fr_auto_1fr] md:items-center md:gap-x-6'
  >
    <span className='flex items-center gap-2 font-medium'>
      <Inbox className='text-muted-foreground size-3.5' aria-hidden />
      Webhooks
    </span>
    <div className='flex flex-wrap gap-x-5 gap-y-1'>
      <Metric label='Accepted' value={delivery.accepted} />
      <Metric label='Duplicates' value={delivery.duplicate} />
      <Metric label='Unknown types' value={delivery.ignored} />
      <Metric
        label='Malformed'
        value={delivery.rejectedInvalid}
        attention={delivery.rejectedInvalid > 0}
      />
      <Metric
        label='Bad signatures (1h)'
        value={delivery.rejectedSignatureLastHour}
        attention={delivery.rejectedSignatureLastHour > 0}
      />
    </div>
    <span className='flex items-center gap-2 font-medium'>
      <Activity className='text-muted-foreground size-3.5' aria-hidden />
      Processing
    </span>
    <div className='flex flex-wrap gap-x-5 gap-y-1'>
      <Metric
        label='Backlog'
        value={pipeline.pending}
        attention={pipeline.pending > 0}
      />
      {pipeline.oldestPendingAgeMs !== null && (
        <Metric
          label='Oldest'
          value={formatDuration(pipeline.oldestPendingAgeMs)}
          attention
        />
      )}
      <Metric
        label='Quarantined'
        value={pipeline.quarantined}
        attention={pipeline.quarantined > 0}
      />
    </div>
  </footer>
);
