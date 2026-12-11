'use client';

import { ToastIconProps } from '@/@types/components/shared.types';
import { cn } from 'cn';
import {
  CircleCheck,
  Info,
  Loader2,
  OctagonX,
  TriangleAlert,
  X,
} from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

// Icon shown on the left of a toast.
const ToastIcon = ({ icon: Icon, className }: ToastIconProps) => (
  <span
    className={cn(
      'grid size-9 shrink-0 place-items-center rounded-full',
      className
    )}
  >
    <Icon className='size-4' />
  </span>
);

// App toast container with the card style and per-type icons.
const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme='light'
    position='bottom-right'
    closeButton
    icons={{
      success: (
        <ToastIcon
          icon={CircleCheck}
          className='bg-status-good/15 text-status-good-text'
        />
      ),
      info: <ToastIcon icon={Info} className='bg-primary/12 text-primary' />,
      warning: (
        <ToastIcon
          icon={TriangleAlert}
          className='bg-status-warning/20 text-status-warning-text'
        />
      ),
      error: (
        <ToastIcon
          icon={OctagonX}
          className='bg-status-critical/12 text-status-critical-text'
        />
      ),
      loading: (
        <ToastIcon
          icon={Loader2}
          className='bg-primary/12 text-primary [&_svg]:animate-spin'
        />
      ),
      close: <X className='size-3.5' />,
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast:
          'bg-card shadow-card relative flex w-[var(--width)] items-start gap-3 overflow-hidden rounded-[16px] border p-4 pr-10 font-sans before:absolute before:inset-y-0 before:left-0 before:w-1',
        content: 'min-w-0 flex-1 pt-0.5',
        title: 'text-foreground text-sm font-semibold',
        description: 'text-muted-foreground mt-1 text-xs leading-relaxed',
        icon: 'm-0 size-9 shrink-0',
        closeButton:
          'text-muted-foreground hover:bg-muted hover:text-foreground absolute top-3 right-3 grid size-6 place-items-center rounded-full transition-colors',
        actionButton:
          'bg-brand text-primary-foreground mt-3 h-7 self-end rounded-full px-3 text-xs font-medium',
        success: 'before:bg-status-good',
        info: 'before:bg-primary',
        warning: 'before:bg-status-warning',
        error: 'before:bg-status-critical',
      },
    }}
    {...props}
  />
);

export { Toaster };
