# CallPulse design

## How it works

A telephony vendor sends call events as webhooks. CallPulse checks that each one is genuine, **saves it before replying**, turns the saved events into the current state of every call and agent, and pushes that state to a live dashboard.

```mermaid
flowchart LR
  V[Vendor / simulator] -- "POST /webhooks/calls<br/>signed with HMAC" --> W
  subgraph API["API (Express)"]
    W["check signature,<br/>validate, save"] -- "one transaction" --> DB
    W -. "wake up" .-> P["projector<br/>updates calls and agents"]
    P -- "run changed" --> H["live push (SSE)"]
    S["stats and snapshot<br/>endpoints"] -- "finish pending events, then read" --> DB
    A["AI assistant"] -- "read-only lookups" --> DB
  end
  DB[("Postgres<br/>events · calls · agents<br/>runs · webhook_logs")]
  P <-- "claim next event" --> DB
  H --> D[Dashboard<br/>Next.js]
  D -- "load once, poll if live push fails" --> S
  A <--> G[Gemini]
```

1. **Receive.** The API verifies the signature (HMAC-SHA256 of the raw body), validates the JSON and saves the event in one database transaction. It replies `200` (saved or duplicate), `202` (unknown type), `400` (malformed), `401` (bad signature) or `503` if the database is down, so the vendor retries.
2. **Process.** A background loop (the projector) takes the oldest unprocessed event and updates the call or agent row. A failed event is retried after 1, 2, 4 and 8 seconds, then set aside after five attempts.
3. **Read.** The stats endpoint and the dashboard snapshot first process any events still waiting for that run, so the numbers are always exact.
4. **Live push.** After each update the server sends a fresh snapshot to open dashboards over server-sent events. If the connection drops, the browser reconnects, and falls back to polling after three failures.

## Data and rules

Every table is keyed by `account_id` first, so tenants stay separate. Times are stored as integer milliseconds, so the 20-second SLA boundary is exact.

| Table | What it holds |
| --- | --- |
| `events` | Every accepted event. A unique key `(account_id, run_id, event_id)` blocks duplicates; an empty `processed_at` means "not processed yet". |
| `calls` | One row per call: when it was queued, answered and ended. |
| `agents` | One row per agent: current status. |
| `runs` | The run's clock (latest `occurred_at` seen) and a version number so the dashboard ignores stale updates. |
| `webhook_logs` | One row per delivery, including rejected ones. Never the body. |

**Call state.** There is no state machine. Each event fills in one fact (queued, answered or ended time), and the state is read from which facts exist: waiting, in progress, completed or abandoned. A call whose `queued` event never arrived still counts. Wait time is answered minus queued; "within SLA" means 20 seconds or less.

**Duplicates.** Saving uses `INSERT … ON CONFLICT DO NOTHING`. A repeated event still gets `200`, so the vendor stops retrying, but it is logged and never processed twice.

**Out-of-order events.** Each update gives the same result in any order: for call facts the earliest `occurred_at` wins, for agent status the latest wins, with `event_id` breaking ties. Tests replay every simulator scenario across 50 seeds, in order and shuffled, and expect identical stats.

## Three trade-offs

1. **Postgres as the queue.** Saving and queuing happen in one commit, so an event can never be saved but not queued, and local setup is one container. The cost is throughput, which the scaling section addresses.
2. **Process after replying.** The webhook answers in milliseconds and a processing bug never turns into vendor retries. In return, reads must finish pending events first to stay exact.
3. **Full snapshots instead of changes.** A reconnecting dashboard is correct after one message and nothing has to be replayed. It sends more data per update and would need deltas for runs with thousands of calls.

## Scaling to 10,000 accounts at 5,000 events/s

Not built. 5,000 events/s is about 432 million a day: only 0.5 per second per account on average, but bursty, because a run replays minutes of traffic in seconds. The rules stay the same; what changes is where the work happens.

- **Stateless ingest.** Many API instances behind a load balancer. The HMAC secret is cached in Redis (60 s TTL), so verification needs no database read. A per-account token bucket in Redis returns `429` to a noisy tenant instead of slowing everyone.
- **Kafka as the durable event log.** After verification, the API produces the event to a `webhook-events` topic (`acks=all`, idempotent producer, replication factor 3, key `account_id:run_id`), and replies `2xx` once it is replicated. All events of a run land on one partition, which keeps per-run order and avoids row contention. Kafka absorbs bursts, and keeping seven days of events lets us rebuild any projection by replaying the topic.
- **Processors.** A consumer group reads batches per partition, groups them by run, and applies each group to Postgres in one transaction (tables partitioned by `hash(account_id)`). The offset is committed only after the database commit, so delivery is at-least-once; the dedupe key and order-independent updates make replays harmless. A message that keeps failing goes to a `webhook-events.dlq` topic with the error in its headers and can be replayed after a fix. Delivery logs go to their own topic and are batch-inserted.
- **Email alerts on BullMQ (Redis).** When a projection drops `sla_percent` below an account's threshold, it adds a job to an `alerts` queue with `jobId = account:run:window` (repeat breaches dedupe) and a `delay` (debounce). A worker sends the email through a provider such as SES under a rate `limiter`, with `attempts: 5` and exponential `backoff`, so a mail outage never blocks processing. Kafka suits the high-volume stream; BullMQ suits low-volume jobs that need delays, retries and a UI.
- **Failed jobs can be debugged.** BullMQ keeps failed jobs with `failedReason`, `stacktrace` and `attemptsMade` (`removeOnFail`), and Bull Board lets you inspect and retry them. Exhausted jobs move to a `*-dead` queue and page someone. Every message carries `requestId` and `eventId` for tracing, and consumer lag, queue depth and failure rate go to Prometheus.
- **Reads.** Read replicas for the dashboards, and Redis pub/sub in place of the in-process signals so any API instance can push to the live connections it holds.

## What I cut, known issues, and next steps

**Cut:** authentication on the read APIs (`account_id` is a query parameter), error tracking, browser end-to-end tests in CI, and running more than one API instance.

**Known issues:**
- The free host sleeps after 15 idle minutes and takes 30 to 60 s to wake, longer than the simulator retries. A GitHub Actions ping every 10 minutes keeps it awake, but scheduled runs can be late.
- Rejected deliveries with a bad signature are logged without a `run_id`, because an unverified body is never read.
- Wait times use the run clock (latest `occurred_at`), so if the vendor stops sending, waits stop growing.

**With two more days:** a host that does not sleep; the Kafka and processor split above behind the existing `EventStore` interface, with two API instances; per-account auth on the read APIs; Playwright tests in CI; deltas for large runs; an evaluation set for the AI assistant.
