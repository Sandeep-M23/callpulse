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

Every per-run key and index, including the duplicate check, starts with `account_id`, so tenants stay separate. Times are stored as integer milliseconds, so the 20-second SLA boundary is exact.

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

Not built. That is about 432 million events a day: only 0.5 per second per account on average, but bursty. The rules stay the same; the plumbing changes.

- **Ingest:** stateless API instances behind a load balancer. The HMAC secret is cached in Redis, and a per-account rate limit (`429`) stops one tenant from starving the rest.
- **Kafka event log:** after verification, produce to a `webhook-events` topic (`acks=all`, idempotent producer, replication factor 3, key `account_id:run_id`) and reply `2xx` once replicated. A run stays on one partition, so it stays ordered and avoids row contention. Retention allows replay.
- **Processors:** a consumer group batches events per run, writes them to Postgres (partitioned by `hash(account_id)`) in one transaction, then commits the offset. Delivery is at-least-once, which is safe because writes are idempotent. Poison messages go to a `webhook-events.dlq` topic for replay.
- **Alerts on BullMQ (Redis):** an SLA breach enqueues an email job with `jobId` dedupe, `delay` debounce, `attempts` with exponential `backoff` and a rate `limiter`, so a mail outage never blocks processing.
- **Debugging failures:** BullMQ keeps failed jobs (`failedReason`, `stacktrace`), viewable and retryable in Bull Board, with a `*-dead` queue. Consumer lag, queue depth and failure rate go to Prometheus.
- **Reads:** read replicas, and Redis pub/sub so any instance can push to its own live connections.

## What I cut, known issues, and next steps

**What I cut**
- Authentication on the read APIs (`account_id` is just a query parameter)
- Error tracking
- Browser end-to-end tests in CI

**Known issues**
- The free host sleeps after 15 idle minutes and takes 30 to 60 s to wake, longer than the simulator retries. An external monitor (cron-job.org) pings it every 5 minutes. A GitHub Actions schedule is the backup only: the first version ran once in about 16 hours, because GitHub delays or drops scheduled runs under load.
- Deliveries with a bad signature are logged without a `run_id`, because an unverified body is never read.
- Wait times use the run clock (latest `occurred_at`), so if the vendor stops sending, waits stop growing.

**With two more days I would add**
- A host that does not sleep (a paid always-on instance, or a free always-on VM)
- The Kafka and processor split above, behind the existing `EventStore` interface
- Per-account authentication on the read APIs, plus Playwright tests in CI
