# CallPulse design

## High-level design

The vendor's webhook is verified and **stored durably before we answer**; everything else happens after the `2xx`. The stored event row *is* the job: a projector turns pending events into per-run call and agent state, and the dashboard receives the new state over server-sent events.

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

1. **Ingest (synchronous, decides the status code).** Raw body (64 KB limit) → account lookup → constant-time HMAC check on the exact bytes → parse and validate. One transaction then upserts the run, inserts the event, advances the run clock and writes a `webhook_logs` row. Answers: `200` accepted or duplicate, `202` unknown type, `400` malformed, `401` bad signature or unknown account, `413` too large, `503` if Postgres is down (so the vendor retries).
2. **Projection (asynchronous).** An in-process projector, woken by a kick after each accepted commit (plus a safety poll while traffic is recent), claims the oldest pending event with `FOR UPDATE SKIP LOCKED`, merges it into the call and/or agent row, bumps `runs.version` and marks the event processed, all in one transaction. Failures back off 1, 2, 4, 8 s and are quarantined after five attempts.
3. **Reads.** `GET /api/stats` and the snapshot first apply any of that run's still-pending events, so the stats are exact even if the projector lags.
4. **Live push.** After each projection commit the run hub coalesces changes for 250 ms and sends a full snapshot to every open dashboard on that run; a second hub pushes the run list (500 ms) so new runs appear in under a second. Clients reconnect with backoff and fall back to polling after three failures.

## Low-level design

**Data model.** Every key starts with `account_id` (multi-tenant ready: `/webhooks/:accountId/calls` already works). Times are epoch-ms `bigint`s, so the 20 s SLA boundary is exact integer arithmetic.

| Table | Role |
| --- | --- |
| `events` | The inbox and the queue. `UNIQUE (account_id, run_id, event_id)` is the dedupe key; `processed_at IS NULL` means pending; `process_attempts`, `next_attempt_at`, `last_error` drive retries. Raw payload and its hash are kept. |
| `calls` | One row per call: queued, ringing, answered and ended facts, each with the `event_id` that set it, plus agent and end reason. |
| `agents` | One row per agent: status, name, and the `(occurred_at, event_id)` of the status event that set it. |
| `runs` | Run clock (`max occurred_at`), event count, and a `version` the dashboard uses to ignore stale snapshots. |
| `webhook_logs` | Every delivery, whatever the outcome: status, reason, body hash and size, linked to the stored event. Never stores the body. |

**Call state: facts, not transitions.** A call has no state machine. Each event type owns one fact, and state is derived from which facts exist: waiting (no answer, no end), in progress (answered, not ended), completed, abandoned (ended `abandoned` and never answered). Any call event creates the row, so a call whose `call.queued` never arrived still counts. Wait is `answered − queued`; within SLA is `wait ≤ 20000 ms`.

**Duplicates.** The insert is `ON CONFLICT ON CONSTRAINT events_dedupe_key DO NOTHING RETURNING id`: no id means a duplicate, which still gets `200` (so the vendor stops retrying), is logged, and never reaches the projector. Concurrent retries of the same event resolve to one row inside Postgres. A duplicate `event_id` with a different body keeps the first write and logs a warning. The projector's `processed_at` flag makes re-application impossible even if two paths race.

**Ordering.** Arrival order never matters because every merge is commutative: for call facts the earliest `(occurred_at, event_id)` wins, for agent status the latest wins, with `event_id` breaking ties. `answered` before `queued`, a late `ringing` after the call ended, or a stale status event all converge to the same row. The unit tests replay every simulator check across 50 seeds, in order and shuffled, and assert identical stats.

## Three trade-offs

1. **Postgres as the queue instead of Redis/BullMQ.** Accepting and enqueuing is one commit, so there is no dual-write gap (stored but never queued) and no sweeper, and local setup is one container. The cost is throughput: one event per transaction is fine at simulator volume but would move to Kafka (behind the existing `EventStore` interface) at thousands of events per second.
2. **Asynchronous projection with catch-up on read, instead of projecting inside the request.** The webhook answers in a few milliseconds and a projection bug cannot turn into vendor retries, but reads have to apply pending events first to stay exact. That makes the read path slightly more complex in exchange for a fast, failure-isolated write path.
3. **Full snapshots over SSE instead of deltas.** Every push carries the whole dashboard state, so a reconnecting client is correct after one message and nothing needs replaying or ordering. It costs bandwidth (a few KB per push, coalesced to at most four per second per run) and would need deltas or pagination for runs with thousands of calls.

## What I cut, known bugs, and two more days

**Cut:** authentication on the read APIs (anyone with the URL can read runs; `account_id` is a query parameter), error tracking, browser end-to-end tests in CI, a keep-alive ping for the free host, and multi-instance support (the projector kick and live bus are in-process `EventEmitter`s).

**Known issues and limits:**
- A sleeping free-tier host takes 30–60 s to wake, longer than the simulator's ~14 s retry window. A scheduled GitHub Actions ping every 10 minutes keeps Render awake, but scheduled workflows are best-effort, so a first delivery against a cold deployment can still fail.
- Bad-signature deliveries are logged without a `run_id` (an unverified body is never read), so per-run delivery counts show them only as an account-wide figure.
- Waiting times are measured on the run clock (latest `occurred_at`), not wall time; if the vendor stops sending, waits stop growing.
- The run list shows the 50 most recent runs; recent calls show 25.
- The AI assistant is limited by Gemini's free-tier rate limits and can still phrase an answer imperfectly; it shows which data it checked so answers can be verified.

**With two more days:** move the API to a host that does not sleep (or add a second health probe from outside GitHub); switch the projector kick and live bus to Postgres `LISTEN/NOTIFY` and run two instances; add per-account auth on the read APIs; Playwright tests for the dashboard in CI (reconnect, run switching, live updates); send deltas instead of full snapshots for large runs; and build a small evaluation set for the assistant's answers.
