import { RunSnapshot } from '@/@types/api';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

interface ItemProps {
  label: string;
  value: string | number;
  attention?: boolean;
}

const Item = ({ label, value, attention }: ItemProps) => (
  <span className='inline-flex items-baseline gap-1 whitespace-nowrap'>
    {label}
    <span
      className={cn(
        'text-foreground font-semibold tabular-nums',
        attention && TONES.warning.text
      )}
    >
      {attention && <span className='sr-only'>Needs attention: </span>}
      {value}
    </span>
  </span>
);

interface SystemHealthProps {
  delivery: RunSnapshot['delivery'];
  pipeline: RunSnapshot['pipeline'];
}

/** One thin line: what the vendor sent and how far processing is behind. */
export const SystemHealth = ({ delivery, pipeline }: SystemHealthProps) => (
  <footer
    aria-label='System health'
    className='text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px]'
  >
    <span className='text-label-foreground font-semibold uppercase'>
      Webhooks
    </span>
    <Item label='Accepted' value={delivery.accepted} />
    <Item label='Duplicates' value={delivery.duplicate} />
    <Item label='Unknown types' value={delivery.ignored} />
    <Item
      label='Malformed'
      value={delivery.rejectedInvalid}
      attention={delivery.rejectedInvalid > 0}
    />
    <Item
      label='Bad signatures (1h)'
      value={delivery.rejectedSignatureLastHour}
      attention={delivery.rejectedSignatureLastHour > 0}
    />
    <span className='bg-border h-3 w-px' aria-hidden />
    <span className='text-label-foreground font-semibold uppercase'>
      Processing
    </span>
    <Item
      label='Backlog'
      value={pipeline.pending}
      attention={pipeline.pending > 0}
    />
    {pipeline.oldestPendingAgeMs !== null && (
      <Item
        label='Oldest'
        value={formatDuration(pipeline.oldestPendingAgeMs)}
        attention
      />
    )}
    <Item
      label='Quarantined'
      value={pipeline.quarantined}
      attention={pipeline.quarantined > 0}
    />
  </footer>
);
