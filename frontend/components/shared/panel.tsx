import { cn } from '@/lib/utils';

interface PanelProps {
  title: string;
  /** Small count or note beside the title. */
  meta?: React.ReactNode;
  /** Right side of the header: a tag, legend or control. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Let the body scroll inside the card instead of growing the page. */
  scroll?: boolean;
}

/** The one card shape: white, 20px radius, soft shadow, fills its grid cell. */
export const Panel = ({
  title,
  meta,
  action,
  children,
  className,
  contentClassName,
  scroll,
}: PanelProps) => (
  <section
    aria-label={title}
    className={cn(
      'bg-card text-card-foreground shadow-card flex min-h-0 min-w-0 flex-col gap-4 rounded-[20px] p-5',
      className
    )}
  >
    <header className='flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2'>
      <h2 className='flex items-baseline gap-2 text-[15px] font-semibold'>
        {title}
        {meta !== undefined && (
          <span className='text-muted-foreground text-xs font-medium tabular-nums'>
            {meta}
          </span>
        )}
      </h2>
      {action}
    </header>
    <div
      className={cn(
        'min-h-0 flex-1',
        scroll && '-mr-2 overflow-y-auto pr-2',
        contentClassName
      )}
    >
      {children}
    </div>
  </section>
);
