import { useId } from 'react';
import { cn } from '@/lib/utils';

/** CallPulse mark: a pulse line on the brand gradient (also app/icon.svg). */
export const LogoMark = ({ className }: TClassName) => {
  const gradientId = useId();
  return (
    <svg
      viewBox='0 0 64 64'
      className={cn('size-10 shrink-0', className)}
      aria-hidden
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1='6'
          y1='4'
          x2='58'
          y2='60'
          gradientUnits='userSpaceOnUse'
        >
          <stop offset='0' stopColor='#8b4dff' />
          <stop offset='0.55' stopColor='#702dff' />
          <stop offset='1' stopColor='#4a3aff' />
        </linearGradient>
      </defs>
      <rect width='64' height='64' rx='18' fill={`url(#${gradientId})`} />
      <path
        d='M11 34h9.5l5-12 7.5 21 6-15.5 3.8 6.5H53'
        fill='none'
        stroke='#fff'
        strokeWidth='5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
};

/** Mark + uppercase gradient wordmark, as in the template's brand lockup. */
export const Logo = ({ className }: TClassName) => (
  <span className={cn('flex items-center gap-2.5', className)}>
    <LogoMark />
    <span className='bg-[linear-gradient(90deg,#702dff_3%,#7550fb_29%,#4a3aff_74%)] bg-clip-text text-base font-extrabold tracking-wide text-transparent uppercase'>
      CallPulse
    </span>
    <span className='sr-only'>CallPulse</span>
  </span>
);
