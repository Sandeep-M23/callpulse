import {
  PartialEventIds,
  WebhookOutcome,
} from '../../../shared/interfaces/webhookEvent';

// How to answer and log a delivery that is not stored
export interface RejectOptions {
  status: number;
  outcome: WebhookOutcome;
  reason: string;
  message: string;
  ids?: PartialEventIds;
}
