import { cn } from '@/lib/utils';

/** "Agent 1" → "A1", "Maya Patel" → "MP". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

interface AvatarProps {
  children: React.ReactNode;
  className?: string;
}

/** Round light-purple badge for a person or a call, matching the sidebar's run icons. */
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
