import { RunRef } from '../../../shared/interfaces/liveBus';

// One step of an interaction: user input, model thought or output, a tool call from the model, or a tool result from us
export interface InteractionStep {
  type: string;
  content?: { type: string; text?: string }[];
  name?: string;
  arguments?: Record<string, unknown>;
  id?: string;
  signature?: string;
  call_id?: string;
  result?: { type: 'text'; text: string }[];
}

// The model call the assistant loop depends on: full history in, the model's new steps out; tests pass a fake
export type GenerateSteps = (
  history: InteractionStep[]
) => Promise<InteractionStep[]>;

// A read-only lookup the model can ask for, scoped to one run
export type AssistantTool = (
  run: RunRef,
  args: Record<string, unknown>
) => Promise<unknown>;

// A tool the model used while answering, shown to the user for transparency
export interface AssistantToolCall {
  name: string;
  args: Record<string, unknown>;
}

// The assistant's reply for one question
export interface AssistantAnswer {
  answer: string;
  toolCalls: AssistantToolCall[];
}

// A webhook_logs row joined to its stored event
export interface AssistantLogRow {
  id: string;
  received_at: Date;
  outcome: string;
  http_status: number;
  reason: string | null;
  event_id: string | null;
  event_type: string | null;
  call_id: string | null;
  agent_id: string | null;
  occurred_at_ms: string | null;
}

// Non-accepted deliveries for one outcome and subject
export interface AssistantProblemRow {
  outcome: string;
  call_id: string | null;
  agent_id: string | null;
  n: string;
}

// The parts of an Interactions API response the client reads
export interface InteractionResponse {
  status?: string;
  steps?: InteractionStep[];
}
