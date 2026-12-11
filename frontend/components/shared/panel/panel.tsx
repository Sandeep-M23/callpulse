import { PanelProps } from '@/@types/components/shared.types';
import { cn } from 'cn';
import { InfoTip } from '@/components/shared/tooltip/infoTip';

// Standard card: header with title, info and action over the content.
export const Panel = ({
  title,
  description,
  info,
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
    <header className='flex items-center justify-between gap-4 border-b px-5 py-4'>
      <div className='flex min-w-0 flex-1 items-stretch gap-3'>
        <div className='min-w-0'>
          <div className='flex items-center gap-1.5'>
            <h2 className='truncate text-base leading-tight font-bold tracking-tight'>
              {title}
            </h2>
            {info && <InfoTip content={info} />}
          </div>
          {description && (
            <p className='text-muted-foreground mt-1 truncate text-xs'>
              {description}
            </p>
          )}
        </div>
      </div>
      {action && <div className='shrink-0'>{action}</div>}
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
