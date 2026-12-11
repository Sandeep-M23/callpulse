# CallPulse design

## High-level design

The vendor's webhook is verified and **stored durably before we answer**; everything else happens after the `2xx`. The stored event row *is* the job: a projector turns pending events into per-run call and agent state, and the dashboard receives new state over server-sent events.

```mermaid
flowchart LR
  V[Vendor / simulator] -- "POST /webhooks/calls<br/>X-Signature HMAC" --> W
  subgraph API["API process (Express)"]
    W["webhook pipeline<br/>raw body → account → signature → parse"] -- "one transaction" --> DB
    W -. "kick" .-> P["projector<br/>claim → merge → commit"]
    P -- "run changed" --> H["SSE hubs<br/>run snapshot · run list"]
    S["GET /api/stats<br/>GET /api/runs/:id/snapshot"] -- "catch up pending, then read" --> DB
    A["POST /api/runs/:id/assistant"] -- "read-only tools" --> DB
  end
  DB[("Postgres<br/>events = inbox + queue<br/>calls · agents · runs<br/>webhook_logs")]
  P <-- "FOR UPDATE SKIP LOCKED" --> DB
  H -- "event: snapshot / runs" --> D[Dashboard<br/>Next.js]
  D -- "REST on load, polling fallback" --> S
  A <-- "Interactions API" --> G[Gemini]
```

1. **Ingest (synchronous, decides the status code).** Raw body (64 KB limit) → account lookup → constant-time HMAC check on the exact bytes → parse and validate. One transaction upserts the run, inserts the event, advances the run clock and writes a `webhook_logs` row. Answers: `200` accepted or duplicate, `202` unknown type, `400` malformed, `401` bad signature, `413` too large, `503` if Postgres is down (so the vendor retries).
2. **Projection (asynchronous).** An in-process projector, woken after each accepted commit, claims the oldest pending event with `FOR UPDATE SKIP LOCKED`, merges it into the call and/or agent row, bumps `runs.version` and marks the event processed, in one transaction. Failures back off 1, 2, 4, 8 s and are quarantined after five attempts.
3. **Reads and live push.** Stats and snapshots first apply that run's pending events, so they are exact even if the projector lags. After each projection commit a hub coalesces changes for 250 ms and pushes a full snapshot to every open dashboard; clients reconnect with backoff and fall back to polling after three failures.

## Low-level design

**Data model.** Every key starts with `account_id`, so tenants are already isolated. Times are epoch-ms `bigint`s, so the 20 s SLA boundary is exact integer arithmetic.

| Table | Role |
| --- | --- |
| `events` | Inbox and queue. `UNIQUE (account_id, run_id, event_id)` dedupes; `processed_at IS NULL` means pending; `process_attempts`, `next_attempt_at`, `last_error` drive retries. |
| `calls` | One row per call: queued, ringing, answered and ended facts, each with the `event_id` that set it. |
| `agents` | One row per agent: status, name, and the `(occurred_at, event_id)` that set it. |
| `runs` | Run clock (`max occurred_at`), event count, and a `version` that lets the dashboard ignore stale snapshots. |
| `webhook_logs` | Every delivery whatever the outcome: status, reason, body hash. Never stores the body. |

**Call state: facts, not transitions.** Each event type owns one fact and state is derived from which facts exist: waiting (no answer, no end), in progress (answered, not ended), completed, abandoned (ended `abandoned`, never answered). Any call event creates the row, so a call whose `call.queued` never arrived still counts. Wait is `answered − queued`; within SLA is `wait ≤ 20000 ms`.

**Duplicates.** `INSERT … ON CONFLICT ON CONSTRAINT events_dedupe_key DO NOTHING RETURNING id`: no id means a duplicate, which still gets `200` (so the vendor stops retrying), is logged, and never reaches the projector. Concurrent retries resolve to one row; a duplicate `event_id` with a different body keeps the first write and logs a warning.

**Ordering.** Every merge is commutative: for call facts the earliest `(occurred_at, event_id)` wins, for agent status the latest wins, with `event_id` as tie-breaker. `answered` before `queued`, a late `ringing`, or a stale status event all converge to the same row. Unit tests replay every simulator check across 50 seeds, in order and shuffled, and assert identical stats.

## Three trade-offs

1. **Postgres as the queue instead of Redis/BullMQ.** Accepting and enqueuing is one commit: no dual-write gap (stored but never queued), no sweeper, one container locally. The cost is throughput; one event per transaction suits simulator volume, not 5,000 events/s (see below).
2. **Asynchronous projection with catch-up on read.** The webhook answers in milliseconds and a projection bug cannot become vendor retries, but reads must apply pending events first to stay exact.
3. **Full snapshots over SSE instead of deltas.** A reconnecting client is correct after one message and nothing needs replaying. It costs bandwidth (a few KB, at most four pushes per second per run) and would need deltas for runs with thousands of calls.

## Scaling to 10,000 accounts at 5,000 events/s

Not built. 5,000 events/s is about 432 M a day: only 0.5 events/s per account on average, but bursty (a run replays minutes of traffic in seconds), so it needs tenant isolation and burst absorption.

- **Stateless ingest.** N API instances behind a load balancer, autoscaled on CPU and p99 latency. The HMAC secret comes from an in-process LRU backed by Redis (60 s TTL, invalidated on rotation), so verification needs no database read. A per-account token bucket in Redis (Lua) returns `429` to a noisy tenant instead of starving the rest.
- **Transactional outbox, then BullMQ.** The durable write stays in Postgres: micro-batched multi-row `INSERT … ON CONFLICT DO NOTHING` into `events` partitioned by `hash(account_id)`, so a `2xx` still means stored. A relay claims new rows with `FOR UPDATE SKIP LOCKED` and calls `queue.addBulk` with `jobId = event pk`, so a re-run relay cannot duplicate a job. Delivery is at-least-once and merges are idempotent, so redelivery is harmless.
- **Sharded queues.** `{events-0..N-1}` on Redis (hash-tagged names keep each queue in one cluster slot), shard = `hash(account_id) mod N`, a horizontally scaled worker pool per shard group. A job is a micro-batch for one run, applied in one transaction with one `FOR UPDATE` per row rather than per event. A hot account only slows its own shard.
- **Alert service.** When a projection drops `sla_percent` below an account's threshold it enqueues on a separate `alerts` queue with `jobId = account:run:window` (repeat breaches dedupe) and a `delay` (debounce). The alerts worker sends the email through a provider (SES/SendGrid) under a BullMQ `limiter`, with `attempts: 5` and exponential `backoff`, so a provider outage never blocks projection.
- **Failed jobs are debuggable.** BullMQ keeps failed jobs with `failedReason`, `stacktrace` and `attemptsMade` (`removeOnFail: { age, count }`), browsable and retryable in Bull Board. After the last attempt the worker's `failed` handler moves the job to a `*-dead` queue and pages; the event row is still in Postgres, so it can be replayed by id. Jobs log `jobId`, `requestId` and `eventId` to trace webhook to projection, and queue depth, oldest-job age and failure rate go to Prometheus (today's `pipeline` block is the single-node version).
- **Read side.** Partitioned projection tables, read replicas for dashboards, and Redis pub/sub in place of the in-process `projectorSignal` and `liveBus`, so any instance can push to the SSE clients it holds.

## What I cut, known bugs, and two more days

**Cut:** authentication on the read APIs (`account_id` is a query parameter), error tracking, browser end-to-end tests in CI, and multi-instance support (the projector kick and live bus are in-process `EventEmitter`s).

**Known issues:**
- A sleeping free-tier host takes 30–60 s to wake, longer than the simulator's ~14 s retry window. A GitHub Actions ping every 10 minutes keeps Render awake, but scheduled workflows are best-effort, so a first delivery to a cold deployment can still fail.
- Bad-signature deliveries are logged without a `run_id` (an unverified body is never read), so they show only in the account-wide count.
- Waits are measured on the run clock (latest `occurred_at`), so if the vendor stops sending, waits stop growing.
- The AI assistant is bound by Gemini's free-tier rate limits; it shows which data it checked so answers can be verified.

**With two more days:** a host that does not sleep, then the outbox-to-BullMQ step behind the existing `EventStore` interface with two API instances; per-account auth on the read APIs; Playwright tests in CI (reconnect, run switching, live updates); deltas instead of full snapshots for large runs; an evaluation set for the assistant's answers.
