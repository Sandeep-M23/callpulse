'use client';

import {
  Activity,
  Clock,
  Hourglass,
  LayoutDashboard,
  PhoneCall,
  Settings,
  Users,
} from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useActiveSection } from '@/hooks/useActiveSection';
import { ConnectionState } from '@/hooks/useLiveRun';
import { cn } from '@/lib/utils';
import { formatClock } from '@/utils/helpers/format';
import { SLA_TARGET_OPTIONS } from './hero-card';

export const SECTIONS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'activity', label: 'Queue activity', icon: Activity },
  { id: 'queue', label: 'Queue', icon: Hourglass },
  { id: 'calls', label: 'Recent calls', icon: PhoneCall },
  { id: 'agents', label: 'Agents', icon: Users },
] as const;

interface TopBarProps {
  runs: RunSummary[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  slaTarget: number;
  onSlaTargetChange: (value: number) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  clockMs: number | null;
  hasSnapshot: boolean;
}

type SettingsProps = Pick<
  TopBarProps,
  'followLatest' | 'onFollowLatestChange' | 'slaTarget' | 'onSlaTargetChange'
>;

const SettingsButton = ({
  followLatest,
  onFollowLatestChange,
  slaTarget,
  onSlaTargetChange,
}: SettingsProps) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type='button'
        aria-label='Settings'
        className='hover:bg-muted focus-visible:ring-ring data-[state=open]:bg-secondary data-[state=open]:text-primary grid size-10 shrink-0 place-items-center rounded-full border outline-none focus-visible:ring-2'
      >
        <Settings className='size-4' aria-hidden />
      </button>
    </PopoverTrigger>
    <PopoverContent align='end' className='w-72 space-y-4 rounded-[12px] p-4'>
      <h2 className='text-label-foreground text-xs font-semibold tracking-wide uppercase'>
        Settings
      </h2>
      <div className='flex items-center justify-between gap-3'>
        <Label htmlFor='follow-latest' className='flex-col items-start gap-0.5'>
          <span className='text-sm font-medium'>Follow latest run</span>
          <span className='text-muted-foreground text-xs font-normal'>
            Switch to new runs as they start
          </span>
        </Label>
        <Switch
          id='follow-latest'
          checked={followLatest}
          onCheckedChange={onFollowLatestChange}
        />
      </div>
      <div className='flex items-center justify-between gap-3'>
        <div className='space-y-0.5'>
          <p className='text-sm font-medium'>SLA target</p>
          <p className='text-muted-foreground text-xs'>
            Alert below this service level
          </p>
        </div>
        <Select
          value={String(slaTarget)}
          onValueChange={(v) => onSlaTargetChange(Number(v))}
        >
          <SelectTrigger
            size='sm'
            aria-label='SLA target'
            className='h-8 w-20 rounded-full text-xs'
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SLA_TARGET_OPTIONS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </PopoverContent>
  </Popover>
);

/** Sticky bar: overview links (current section highlighted), sim clock, settings. */
export const TopBar = ({
  runs,
  selectedRunId,
  onSelectRun,
  connection,
  lastUpdateAt,
  clockMs,
  hasSnapshot,
  ...settings
}: TopBarProps) => {
  const [active, selectSection] = useActiveSection(
    SECTIONS.map((s) => s.id),
    hasSnapshot
  );

  return (
    <header className='bg-background/90 sticky top-0 z-30 -mx-4 flex flex-col gap-3 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0 lg:pt-5'>
      {/* Phones: the sidebar is hidden, so brand, run picker and status live here. */}
      <div className='flex items-center justify-between gap-3 lg:hidden'>
        <Logo />
        <ConnectionStatus state={connection} lastUpdateAt={lastUpdateAt} />
      </div>
      <div className='lg:hidden'>
        <Select value={selectedRunId ?? undefined} onValueChange={onSelectRun}>
          <SelectTrigger
            aria-label='Run'
            className='h-11 w-full rounded-[12px] text-xs'
          >
            <SelectValue placeholder='No runs yet' />
          </SelectTrigger>
          <SelectContent>
            {runs.map((run) => (
              <SelectItem key={run.runId} value={run.runId} className='text-xs'>
                {run.runId}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className='bg-card shadow-card flex items-center gap-3 rounded-[20px] p-2 pl-3'>
        <nav aria-label='Overview' className='min-w-0 flex-1 overflow-x-auto'>
          <ul className='flex items-center gap-1'>
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = hasSnapshot && active === section.id;
              return (
                <li key={section.id} className='shrink-0'>
                  <a
                    href={`#${section.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => selectSection(section.id)}
                    title={section.label}
                    className={cn(
                      'focus-visible:ring-ring flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2',
                      isActive
                        ? 'bg-secondary text-primary'
                        : 'text-foreground hover:text-primary'
                    )}
                  >
                    <Icon className='size-4' aria-hidden />
                    {/* Icon-only on phones so all five links fit. */}
                    <span className='sr-only sm:not-sr-only'>
                      {section.label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          className='hidden h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs sm:inline-flex'
          title='Simulated time: the latest event time seen in this run'
        >
          <Clock className='text-muted-foreground size-3.5' aria-hidden />
          <span className='sr-only'>Simulated time</span>
          <span className='font-semibold tabular-nums'>
            {formatClock(clockMs)}
          </span>
          <span className='text-muted-foreground'>sim</span>
        </div>
        <SettingsButton {...settings} />
      </div>
    </header>
  );
};
