'use client';

import {
  Activity,
  Hourglass,
  LayoutDashboard,
  PhoneCall,
  Radio,
  Target,
  Users,
} from 'lucide-react';
import { RunSummary } from '@/@types/api';
import { ConnectionStatus } from '@/components/shared/connection-status';
import { Logo } from '@/components/shared/logo';
import { Label } from '@/components/ui/label';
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
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/utils/helpers/format';
import { SLA_TARGET_OPTIONS } from './hero-card';

export const SECTIONS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'activity', label: 'Queue activity', icon: Activity },
  { id: 'queue', label: 'Queue', icon: Hourglass },
  { id: 'calls', label: 'Recent calls', icon: PhoneCall },
  { id: 'agents', label: 'Agents', icon: Users },
] as const;

interface SidebarProps {
  runs: RunSummary[];
  runQuery: string;
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  followLatest: boolean;
  onFollowLatestChange: (value: boolean) => void;
  slaTarget: number;
  onSlaTargetChange: (value: number) => void;
  connection: ConnectionState;
  lastUpdateAt: number | null;
  hasSnapshot: boolean;
}

const SectionLabel = ({ children }: TChildren) => (
  <h2 className='text-label-foreground py-2 text-sm font-semibold tracking-wide uppercase'>
    {children}
  </h2>
);

/** Template sidebar: logo, OVERVIEW nav, RUNS list, SETTINGS pinned at the bottom. */
export const Sidebar = ({
  runs,
  runQuery,
  selectedRunId,
  onSelectRun,
  followLatest,
  onFollowLatestChange,
  slaTarget,
  onSlaTargetChange,
  connection,
  lastUpdateAt,
  hasSnapshot,
}: SidebarProps) => {
  const now = useNow(5_000);
  const active = useActiveSection(
    SECTIONS.map((s) => s.id),
    hasSnapshot
  );
  const visible = runs.filter((run) =>
    run.runId.toLowerCase().includes(runQuery.toLowerCase())
  );

  return (
    <aside className='bg-card shadow-card sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[248px] shrink-0 flex-col gap-8 rounded-[20px] px-6 py-8 lg:flex'>
      <Logo />

      <nav aria-label='Overview' className='space-y-1'>
        <SectionLabel>Overview</SectionLabel>
        <ul className='space-y-0.5'>
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = hasSnapshot && active === section.id;
            return (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'focus-visible:ring-ring flex items-center gap-3 rounded-full py-2 text-sm font-medium outline-none focus-visible:ring-2',
                    isActive
                      ? 'text-primary'
                      : 'text-foreground hover:text-primary'
                  )}
                >
                  <Icon className='size-4' aria-hidden />
                  {section.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label='Runs' className='flex min-h-0 flex-1 flex-col gap-1'>
        <SectionLabel>
          Runs{' '}
          <span className='text-muted-foreground ml-1 font-normal'>
            {runs.length}
          </span>
        </SectionLabel>
        <ul className='-mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2'>
          {visible.map((run) => {
            const isActive = run.runId === selectedRunId;
            return (
              <li key={run.runId}>
                <button
                  type='button'
                  onClick={() => onSelectRun(run.runId)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'focus-visible:ring-ring flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-2',
                    isActive ? 'bg-secondary' : 'hover:bg-muted'
                  )}
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-primary/15 text-primary'
                    )}
                  >
                    <Radio className='size-3.5' aria-hidden />
                  </span>
                  <span className='min-w-0'>
                    <span
                      className={cn(
                        'block truncate text-[13px] font-medium',
                        isActive && 'text-primary'
                      )}
                    >
                      {run.runId}
                    </span>
                    <span className='text-muted-foreground block text-[10px] tabular-nums'>
                      {run.eventCount} events
                      {now ? ` · ${timeAgo(run.lastEventAt, now)}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className='text-muted-foreground px-2 py-2 text-xs'>
              {runs.length ? 'No runs match your search.' : 'No runs yet.'}
            </li>
          )}
        </ul>
      </nav>

      <div className='space-y-3'>
        <SectionLabel>Settings</SectionLabel>
        <div className='flex items-center justify-between gap-2'>
          <Label htmlFor='follow-latest' className='text-sm font-medium'>
            Follow latest run
          </Label>
          <Switch
            id='follow-latest'
            checked={followLatest}
            onCheckedChange={onFollowLatestChange}
          />
        </div>
        <div className='flex items-center justify-between gap-2'>
          <span className='flex items-center gap-2 text-sm font-medium'>
            <Target className='size-4' aria-hidden />
            SLA target
          </span>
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
        <ConnectionStatus
          state={connection}
          lastUpdateAt={lastUpdateAt}
          className='w-full'
        />
      </div>
    </aside>
  );
};
