import { ComponentType, ReactNode } from 'react';
import { AssistantAnswer } from '@/@types/api/assistant.types';
import {
  AgentStatus,
  AgentView,
  RecentCall,
  RecentOutcome,
  RunSnapshot,
  RunSummary,
  WaitingCall,
} from '@/@types/api/runs.types';
import { ConnectionState } from '@/@types/hooks/liveRun.types';
import { InfoContent, Tone } from '@/@types/components/shared.types';

export type AgentFilter = 'all' | AgentStatus;

export interface AgentsPanelProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
  className?: string;
}

export interface StatCardProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  footer: ReactNode;
  info: InfoContent;
}

export interface ServiceLevelBarProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
}

export type ChartRange = 'all' | '5m' | '1m';

export interface ChartTooltipProps {
  active?: boolean;
  label?: number;
  payload?: { dataKey: string; value: number }[];
  start: number;
  last: number;
}

export interface QueuePanelProps {
  runId: string;
  calls: WaitingCall[];
  agents: AgentView[];
  clockMs: number | null;
  className?: string;
}

export type OutcomeFilter = 'all' | RecentOutcome;

export interface RecentCallsProps {
  runId: string;
  calls: RecentCall[];
  agents: AgentView[];
  className?: string;
}

export interface SidebarProps {
  runs: RunSummary[];
  runQuery: string;
  onRunQueryChange: (value: string) => void;
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
}

export type SlaState = 'on_target' | 'below_target' | 'insufficient';

export interface Indicator {
  label: string;
  tone: Tone;
  icon: ComponentType<{ className?: string }>;
}

export interface HealthRow {
  label: string;
  hint: string;
  value: string | number;
  tone: Tone;
}

export interface HealthButtonProps {
  delivery: RunSnapshot['delivery'];
  pipeline: RunSnapshot['pipeline'];
}

export interface TopBarProps {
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
  startMs: number | null;
  health: Pick<RunSnapshot, 'delivery' | 'pipeline'> | null;
}

export type SettingsProps = Pick<
  TopBarProps,
  'followLatest' | 'onFollowLatestChange' | 'slaTarget' | 'onSlaTargetChange'
>;

export interface StateCardProps {
  variant: 'empty' | 'error';
  title: string;
  description: string;
  footer: string;
}

export interface IndicatorBadgeProps {
  indicator: Indicator;
}

export interface SlaTag {
  tone: Tone;
  text: string;
  icon: ComponentType<{ className?: string }>;
}

export interface StatusRingsProps {
  counts: Record<AgentStatus, number>;
  total: number;
}

export interface AgentRowProps {
  agent: AgentView;
  runId: string;
  clockMs: number | null;
}

export interface ChartSeries {
  key: 'inProgress' | 'waiting';
  label: string;
  tone: Tone;
}

export interface ChartRangeOption {
  value: ChartRange;
  label: string;
}

export interface QueueActivityChartProps {
  snapshot: RunSnapshot;
  className?: string;
}

export interface QueueRowProps {
  call: WaitingCall;
  runId: string;
  clockMs: number | null;
  agentNames: Map<string, string | null>;
}

export interface AssistantMessage {
  id: number;
  question: string;
  answer?: AssistantAnswer;
  error?: string;
}

export interface AssistantPanelProps {
  runId: string;
}

export interface AssistantButtonProps {
  runId: string | null;
}

export interface AnswerBlock {
  kind: 'paragraph' | 'list';
  lines: string[];
}
