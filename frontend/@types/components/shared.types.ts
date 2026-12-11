import { ConnectionState } from '@/@types/hooks/liveRun.types';
import { ComponentType, ReactNode } from 'react';

export interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
  durationMs?: number;
}

export interface AvatarProps {
  children: ReactNode;
  className?: string;
}

export interface BandedColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'center' | 'right';
  hideBelow?: 'sm' | 'md';
  className?: string;
}

export interface BandedTableProps<T> {
  label: string;
  columns: BandedColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
}

export interface ConnectionStatusProps {
  state: ConnectionState;
  lastUpdateAt: number | null;
  clockMs?: number | null;
  startMs?: number | null;
  className?: string;
}

export interface FilterSelectOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  tone?: Tone;
}

export interface FilterSelectProps<T extends string> {
  label: string;
  caption: string;
  value: T;
  options: FilterSelectOption<T>[];
  onChange: (value: T) => void;
  icon?: ComponentType<{ className?: string }>;
  defaultValue?: T;
}

export interface EmptyNoticeProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: ReactNode;
  className?: string;
}

export interface InfoItem {
  term: string;
  text: ReactNode;
  tone?: Tone;
}

export interface InfoContent {
  title: string;
  summary: ReactNode;
  items?: InfoItem[];
  note?: ReactNode;
}

export interface InfoTipProps {
  content: InfoContent;
  className?: string;
}

export interface PanelProps {
  title: string;
  description?: ReactNode;
  info?: InfoContent;
  action?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  scroll?: boolean;
}

export interface PopoverRowProps {
  icon: ComponentType<{ className?: string }>;
  tone: Tone;
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export type Tone =
  'waiting' | 'progress' | 'good' | 'critical' | 'warning' | 'neutral';

export interface ConnectionStateStyle {
  label: string;
  hint: string;
  segment: string;
  dot: string;
  ping: boolean;
}

export interface ToneClasses {
  chip: string;
  mark: string;
  text: string;
  stroke: string;
}

export interface TrendPillProps {
  tone: Tone;
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
  className?: string;
}

export interface ToastIconProps {
  icon: ComponentType<{ className?: string }>;
  className: string;
}
