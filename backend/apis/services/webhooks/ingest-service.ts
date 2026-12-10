import {
  AppendInput,
  AppendResult,
} from '../../../shared/interfaces/event-store';
import { eventStore } from '../../../shared/services/event-store/postgres-event-store';
import { projectorSignal } from '../../../shared/services/projector-signal';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';
import { logger } from '../../../shared/config/logger';

/** Durably accepts a validated event, then nudges the projector. */
export const ingestEvent = async (
  input: AppendInput
): Promise<AppendResult> => {
  const result = await eventStore.append(input);

  if (result.outcome === WEBHOOK_OUTCOMES.ACCEPTED) {
    projectorSignal.kick({
      accountId: input.accountId,
      runId: input.event.runId,
    });
  } else if (result.payloadConflict) {
    logger.warn('Duplicate event_id with a different body; first write kept', {
      requestId: input.delivery.requestId,
      accountId: input.accountId,
      runId: input.event.runId,
      eventId: input.event.eventId,
      eventPk: result.eventPk,
    });
  }

  return result;
};
