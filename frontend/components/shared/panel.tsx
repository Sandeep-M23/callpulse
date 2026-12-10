import { cn } from '@/lib/utils';

interface PanelProps {
  title: string;
  description?: React.ReactNode;
  /** Right side of the header: pills, controls or a legend. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

/** Template card: flat surface, 16px radius, 30px padding, no border. */
export const Panel = ({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: PanelProps) => (
  <section
    aria-label={title}
    className={cn(
      'bg-card text-card-foreground flex min-w-0 flex-col gap-6 rounded-2xl p-5 sm:p-[30px]',
      className
    )}
  >
    <header className='flex flex-wrap items-center justify-between gap-x-4 gap-y-3'>
      <div className='min-w-0 space-y-1.5'>
        <h2 className='text-base font-medium sm:text-lg'>{title}</h2>
        {description && (
          <p className='text-subtle-foreground text-sm'>{description}</p>
        )}
      </div>
      {action}
    </header>
    <div className={cn('min-h-0 flex-1', contentClassName)}>{children}</div>
  </section>
);
