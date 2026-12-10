import { cn } from '@/lib/utils';

interface PanelProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  /** One short line under the title. */
  description?: React.ReactNode;
  /** Right side of the header: a control. */
  action?: React.ReactNode;
  /** A row above the content, usually filters. */
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Let the body scroll inside the card instead of growing the page. */
  scroll?: boolean;
}

/** The one card shape: a header bar (icon, title, description) over the content. */
export const Panel = ({
  title,
  icon: Icon,
  description,
  action,
  toolbar,
  children,
  className,
  contentClassName,
  scroll,
}: PanelProps) => (
  <section
    aria-label={title}
    className={cn(
      'bg-card text-card-foreground shadow-card flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[20px] border',
      className
    )}
  >
    {/* Tinted header band with a solid brand icon, set apart from the content by a rule. */}
    <header className='bg-surface-subtle flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b px-5 py-3.5'>
      <div className='flex min-w-0 items-center gap-3'>
        <span className='bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-[10px]'>
          <Icon className='size-[18px]' aria-hidden />
        </span>
        <div className='min-w-0'>
          <h2 className='truncate text-[15px] leading-tight font-semibold tracking-tight'>
            {title}
          </h2>
          {description && (
            <p className='text-muted-foreground mt-0.5 truncate text-xs'>
              {description}
            </p>
          )}
        </div>
      </div>
      {action}
    </header>
    {toolbar && <div className='px-5 pt-4'>{toolbar}</div>}
    <div
      className={cn(
        'min-h-0 flex-1 px-5 py-4',
        scroll && 'overflow-y-auto',
        contentClassName
      )}
    >
      {children}
    </div>
  </section>
);
