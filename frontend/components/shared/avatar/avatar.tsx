import { AvatarProps } from '@/@types/components/shared.types';
import { cn } from 'cn';

// Round light-purple badge for a person or a call.
export const Avatar = ({ children, className }: AvatarProps) => (
  <span
    className={cn(
      'bg-secondary text-primary grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold',
      className
    )}
    aria-hidden
  >
    {children}
  </span>
);
