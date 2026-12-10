import { cn } from '@/lib/utils';

interface PanelProps {
  title: string;
  description?: React.ReactNode;
  /** Right side of the header: a link, control or legend. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  id?: string;
}

/** Template card: white, 20px radius, soft long shadow, no border. */
export const Panel = ({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
  id,
}: PanelProps) => (
  <section
    id={id}
    aria-label={title}
    className={cn(
      'bg-card text-card-foreground shadow-card flex min-w-0 scroll-mt-28 flex-col gap-5 rounded-[20px] p-5 sm:p-6',
      className
    )}
  >
    <header className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2'>
      <div className='min-w-0 space-y-1'>
        <h2 className='text-base font-medium'>{title}</h2>
        {description && (
          <p className='text-muted-foreground text-xs'>{description}</p>
        )}
      </div>
      {action}
    </header>
    <div className={cn('min-h-0 flex-1', contentClassName)}>{children}</div>
  </section>
);
