import { cn } from '@/lib/utils';

interface PanelProps {
  title: string;
  description?: React.ReactNode;
  /** Right side of the header: a count, a control or a legend. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Defaults to padded content; pass '' for edge-to-edge tables. */
  contentClassName?: string;
}

/** The one card shape every dashboard section uses. */
export const Panel = ({
  title,
  description,
  action,
  children,
  className,
  contentClassName = 'p-5',
}: PanelProps) => (
  <section
    aria-label={title}
    className={cn(
      'bg-card text-card-foreground flex min-w-0 flex-col rounded-xl border',
      className
    )}
  >
    <header className='flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b px-5 py-4'>
      <div className='min-w-0'>
        <h2 className='text-sm font-semibold tracking-tight'>{title}</h2>
        {description && (
          <p className='text-muted-foreground mt-0.5 text-xs'>{description}</p>
        )}
      </div>
      {action}
    </header>
    <div className={cn('min-h-0 flex-1', contentClassName)}>{children}</div>
  </section>
);
