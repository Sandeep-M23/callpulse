import {
  AppendInput,
  AppendResult,
} from '../../../shared/interfaces/eventStore';
import { eventStore } from '../../../shared/services/eventStore/postgresEventStore';
import { projectorSignal } from '../../../shared/services/projectorSignal';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';
import { logger } from '../../../shared/config/logger';

// Durably stores a validated event, then wakes the projector
export const ingestEvent = async (
  input: AppendInput
): Promise<AppendResult> => {
  const result = await eventStore.append(input);

  // New events wake the projector; a duplicate with a different body is kept as first written and logged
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
