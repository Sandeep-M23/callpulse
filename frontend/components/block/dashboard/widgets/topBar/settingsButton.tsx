'use client';

import { SettingsProps } from '@/@types/components/block/dashboard.types';
import {
  PopoverHeading,
  PopoverRow,
} from '@/components/shared/popover/popoverRow';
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
import { SLA_TARGET_OPTIONS } from '@/utils/constants/sla';
import { Radio, Settings, Target } from 'lucide-react';

// Settings popover: follow latest run and service level target.
export const SettingsButton = ({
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
        className='bg-brand text-primary-foreground focus-visible:ring-ring grid size-10 shrink-0 place-items-center rounded-full shadow-[0_4px_12px_-4px_#702dff80] outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-offset-2'
      >
        <Settings className='size-4' aria-hidden />
      </button>
    </PopoverTrigger>
    <PopoverContent align='end' className='w-80 space-y-4 rounded-[14px] p-4'>
      <PopoverHeading title='Dashboard settings' />
      <PopoverRow
        icon={Radio}
        tone='progress'
        label={<label htmlFor='follow-latest'>Follow latest run</label>}
        hint='Open each new run automatically when it starts'
      >
        <Switch
          id='follow-latest'
          checked={followLatest}
          onCheckedChange={onFollowLatestChange}
        />
      </PopoverRow>
      <PopoverRow
        icon={Target}
        tone='good'
        label='Service level target'
        hint='Warn when fewer calls are answered within 20s'
      >
        <Select
          value={String(slaTarget)}
          onValueChange={(v) => onSlaTargetChange(Number(v))}
        >
          <SelectTrigger
            size='sm'
            aria-label='Service level target'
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
      </PopoverRow>
    </PopoverContent>
  </Popover>
);
