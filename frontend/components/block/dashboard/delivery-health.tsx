import { RunSnapshot } from '@/@types/api';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

interface DeliveryHealthProps {
  delivery: RunSnapshot['delivery'];
  pipeline: RunSnapshot['pipeline'];
}

const Item = ({
  label,
  value,
  warn,
}: {
  label: string;
  value: string | number;
  warn?: boolean;
}) => (
  <div className='flex items-baseline gap-1.5'>
    <span className='text-muted-foreground'>{label}</span>
    <span
      className={cn(
        'font-medium tabular-nums',
        warn && 'text-amber-700 dark:text-amber-400'
      )}
    >
      {value}
    </span>
  </div>
);

/** What the vendor sent us and how far the projector is behind. */
export const DeliveryHealth = ({ delivery, pipeline }: DeliveryHealthProps) => (
  <footer
    aria-label='Delivery and processing health'
    className='bg-muted/40 flex flex-wrap gap-x-6 gap-y-2 rounded-lg border px-4 py-3 text-sm'
  >
    <Item label='Accepted' value={delivery.accepted} />
    <Item label='Duplicates' value={delivery.duplicate} />
    <Item label='Ignored types' value={delivery.ignored} />
    <Item
      label='Malformed'
      value={delivery.rejectedInvalid}
      warn={delivery.rejectedInvalid > 0}
    />
    <Item
      label='Bad signatures (1h)'
      value={delivery.rejectedSignatureLastHour}
      warn={delivery.rejectedSignatureLastHour > 0}
    />
    <span className='bg-border hidden h-4 w-px sm:block' aria-hidden />
    <Item
      label='Processing backlog'
      value={pipeline.pending}
      warn={pipeline.pending > 0}
    />
    {pipeline.oldestPendingAgeMs !== null && (
      <Item
        label='Oldest'
        value={formatDuration(pipeline.oldestPendingAgeMs)}
        warn
      />
    )}
    <Item
      label='Quarantined'
      value={pipeline.quarantined}
      warn={pipeline.quarantined > 0}
    />
  </footer>
);
