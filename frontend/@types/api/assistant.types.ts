export interface AssistantToolCall {
  name: string;
  args: Record<string, unknown>;
}

export interface AssistantAnswer {
  answer: string;
  toolCalls: AssistantToolCall[];
}

export type AssistantErrorReason =
  'ai_disabled' | 'ai_rate_limited' | 'ai_unavailable';
