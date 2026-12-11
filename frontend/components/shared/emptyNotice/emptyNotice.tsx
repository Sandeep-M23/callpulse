import { EmptyNoticeProps } from '@/@types/components/shared.types';
import { cn } from 'cn';

// Centred icon, title and hint for a card with nothing to show.
export const EmptyNotice = ({
  icon: Icon,
  title,
  description,
  className,
}: EmptyNoticeProps) => (
  <div
    className={cn(
      'flex h-full min-h-40 flex-col items-center justify-center gap-3 px-6 py-8 text-center',
      className
    )}
  >
    <span className='bg-secondary text-primary ring-secondary/50 grid size-12 place-items-center rounded-full ring-8'>
      <Icon className='size-5' aria-hidden />
    </span>
    <div className='space-y-1'>
      <p className='text-sm font-semibold'>{title}</p>
      {description && (
        <p className='text-muted-foreground mx-auto max-w-64 text-xs leading-relaxed'>
          {description}
        </p>
      )}
    </div>
  </div>
);
