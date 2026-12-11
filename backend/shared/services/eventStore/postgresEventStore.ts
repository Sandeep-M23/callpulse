import { QueryTypes } from 'sequelize';
import { sequelize } from '../../config/db';
import { AppendResult, EventStore } from '../../interfaces/eventStore';
import { WEBHOOK_OUTCOMES } from '../../utils/constants/webhook';
import { insertWebhookLog } from '../webhookLog/webhookLogRepository';

// One transaction per delivery: run row, event row (the projection job), run clock, delivery log
export const createPostgresEventStore = (): EventStore => ({
  append: ({ accountId, event, delivery }) =>
    sequelize.transaction(async transaction => {
      const key = { accountId, runId: event.runId, eventId: event.eventId };

      // Make sure the run exists before its first event
      await sequelize.query(
        `INSERT INTO runs (account_id, run_id, clock_ms)
         VALUES (:accountId, :runId, :occurredAtMs)
         ON CONFLICT (account_id, run_id) DO NOTHING`,
        {
          replacements: { ...key, occurredAtMs: event.occurredAtMs },
          transaction,
        }
      );

      // Store the event; the dedupe key makes concurrent duplicates resolve to one row
      const inserted = await sequelize.query<{ id: string }>(
        `INSERT INTO events
           (account_id, run_id, event_id, type, occurred_at_ms, call_id, agent_id,
            payload, payload_hash)
         VALUES
           (:accountId, :runId, :eventId, :type, :occurredAtMs, :callId, :agentId,
            CAST(:payload AS jsonb), :payloadHash)
         ON CONFLICT ON CONSTRAINT events_dedupe_key DO NOTHING
         RETURNING id`,
        {
          replacements: {
            ...key,
            type: event.type,
            occurredAtMs: event.occurredAtMs,
            callId: event.callId,
            agentId: event.agentId,
            payload: JSON.stringify(event.payload),
            payloadHash: delivery.bodySha256,
          },
          type: QueryTypes.SELECT,
          transaction,
        }
      );

      // New event: advance the run clock and count it
      let result: AppendResult;
      if (inserted.length) {
        result = {
          outcome: WEBHOOK_OUTCOMES.ACCEPTED,
          eventPk: Number(inserted[0].id),
          payloadConflict: false,
        };
        await sequelize.query(
          `UPDATE runs
             SET clock_ms = GREATEST(clock_ms, :occurredAtMs),
                 event_count = event_count + 1,
                 last_event_at = now()
           WHERE account_id = :accountId AND run_id = :runId`,
          {
            replacements: { ...key, occurredAtMs: event.occurredAtMs },
            transaction,
          }
        );
      } else {
        // Duplicate: point at the stored row and flag a different body
        const [existing] = await sequelize.query<{
          id: string;
          payload_hash: string;
        }>(
          `SELECT id, payload_hash FROM events
           WHERE account_id = :accountId AND run_id = :runId AND event_id = :eventId`,
          { replacements: key, type: QueryTypes.SELECT, transaction }
        );
        result = {
          outcome: WEBHOOK_OUTCOMES.DUPLICATE,
          eventPk: Number(existing.id),
          payloadConflict: existing.payload_hash !== delivery.bodySha256,
        };
      }

      // Delivery log row in the same transaction, so it commits with the event
      await insertWebhookLog(
        {
          accountId,
          outcome: result.outcome,
          httpStatus: 200,
          reason: result.payloadConflict ? 'payload_conflict' : null,
          runId: event.runId,
          eventId: event.eventId,
          eventType: event.type,
          eventPk: result.eventPk,
          payloadConflict: result.payloadConflict,
          delivery,
        },
        transaction
      );

      return result;
    }),
});

// Shared instance used by ingest
export const eventStore = createPostgresEventStore();
