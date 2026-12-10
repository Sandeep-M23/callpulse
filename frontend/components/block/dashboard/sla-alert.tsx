'use client';

import { TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatPercent } from '@/utils/helpers/format';

export const SLA_THRESHOLD_OPTIONS = [60, 70, 80, 90, 95];
/** Too few resolved calls make the percentage meaningless. */
export const SLA_MIN_RESOLVED_CALLS = 5;

interface SlaAlertProps {
  breached: boolean;
  slaPercent: number;
  threshold: number;
  onThresholdChange: (value: number) => void;
}

export const SlaAlert = ({
  breached,
  slaPercent,
  threshold,
  onThresholdChange,
}: SlaAlertProps) => (
  <div className='flex flex-col gap-3 sm:flex-row sm:items-start'>
    {breached ? (
      <Alert variant='destructive' className='flex-1'>
        <TriangleAlert />
        <AlertTitle>Service level below target</AlertTitle>
        <AlertDescription>
          {formatPercent(slaPercent)} of resolved calls were answered within 20
          seconds; the target is {threshold}%.
        </AlertDescription>
      </Alert>
    ) : (
      <div className='flex-1' />
    )}
    <div className='text-muted-foreground flex items-center gap-2 text-sm'>
      <span>SLA alert below</span>
      <Select
        value={String(threshold)}
        onValueChange={(v) => onThresholdChange(Number(v))}
      >
        <SelectTrigger
          size='sm'
          className='w-20'
          aria-label='SLA alert threshold'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SLA_THRESHOLD_OPTIONS.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {option}%
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  </div>
);
