import {
  AGENT_STATUSES,
  END_REASONS,
  EVENT_TYPES,
  WEBHOOK_OUTCOMES,
} from '../utils/constants/webhook';

export type WebhookEventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];
export type AgentStatus = (typeof AGENT_STATUSES)[number];
export type EndReason = (typeof END_REASONS)[number];
export type WebhookOutcome =
  (typeof WEBHOOK_OUTCOMES)[keyof typeof WEBHOOK_OUTCOMES];

/** A validated event of a type we know, normalised for storage. */
export interface WebhookEvent {
  eventId: string;
  runId: string;
  type: WebhookEventType;
  occurredAtMs: number;
  callId: string | null;
  agentId: string | null;
  data: Record<string, unknown>;
  /** The parsed body exactly as received, kept for audit and replay. */
  payload: Record<string, unknown>;
}

/** Ids readable from a body even when it is rejected, for the delivery log. */
export interface PartialEventIds {
  runId?: string;
  eventId?: string;
  type?: string;
}

export type ParseWebhookResult =
  | { ok: true; known: true; event: WebhookEvent }
  | { ok: true; known: false; ids: Required<PartialEventIds> }
  | { ok: false; reason: string; ids: PartialEventIds };

export type SignatureCheck =
  | { ok: true }
  | {
      ok: false;
      reason:
        'missing_signature' | 'malformed_signature' | 'signature_mismatch';
    };
