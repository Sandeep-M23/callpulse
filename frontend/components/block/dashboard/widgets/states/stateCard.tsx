import { StateCardProps } from '@/@types/components/block/dashboard.types';
import { LogoMark } from '@/components/shared/logo/logo';
import { CloudOff } from 'lucide-react';

// Centred card for whole-page states: waiting for data or retrying after an error.
export const StateCard = ({
  variant,
  title,
  description,
  footer,
}: StateCardProps) => (
  <div className='flex flex-1 items-center justify-center'>
    <div className='bg-card shadow-card mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-[20px] px-6 py-12 text-center'>
      {variant === 'empty' ? (
        <LogoMark className='size-12' />
      ) : (
        <div className='bg-status-critical/10 text-status-critical-text grid size-12 place-items-center rounded-full'>
          <CloudOff className='size-6' aria-hidden />
        </div>
      )}
      <div className='space-y-1.5'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        <p className='text-subtle-foreground max-w-md text-sm'>{description}</p>
      </div>
      {variant === 'empty' ? (
        <pre className='bg-surface-raised w-full overflow-x-auto rounded-xl p-4 text-left font-mono text-xs'>
          {footer}
        </pre>
      ) : (
        <div className='bg-surface-raised flex w-full items-center justify-center gap-2 rounded-xl p-4 font-mono text-xs'>
          <span className='bg-status-critical size-2 animate-pulse rounded-full motion-reduce:animate-none' />
          {footer}
        </div>
      )}
    </div>
  </div>
);
