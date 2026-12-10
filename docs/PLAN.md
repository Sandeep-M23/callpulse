# CallPulse: plan of action

Living plan for the live call center dashboard take-home (`ASSIGNMENT.md`). Each step ends in its own commit and is approved before the next one starts. Status is updated as steps land.

| # | Step | Status |
|---|---|---|
| 0 | Repo setup | ✅ Done |
| 1 | Base starters (backend + frontend) | ✅ Done |
| 2 | Data model + webhook ingestion | ⏳ Next |
| 3 | Projections + stats endpoint + tests | ⬜ |
| 4 | Live data feed (snapshot + SSE) | ⬜ |
| 5 | Dashboard UI | ⬜ |
| 6 | Deploy (Render + Neon + Vercel) | ⬜ |
| 7 | Hardening, CI, observability | ⬜ |
| 8 | Docs and transcripts | ⬜ |
| 9 | Stretch: AI feature | ⬜ optional |

---

## 1. What we are building

A telephony vendor (the simulator, `simulator/sim.mjs`) POSTs signed webhook events about calls and agents. We build:

1. **Webhook endpoint**: `POST /webhooks/calls`. It verifies, validates, deduplicates and stores events.
2. **Stats endpoint**: `GET /api/stats?run_id=`. It is graded automatically: counts must match exactly, and the decimals within 0.5.
3. **Live dashboard**: shows waiting calls with wait times, agents and their status, the stats, and recent calls with outcomes. It updates without a refresh and recovers after a disconnect.
4. **Public deployment**: the simulator must be able to reach it, and it must stay up for 10 days.
5. **Deliverables**: `README.md` (five commands or fewer, no accounts), `.env.example` files, `DESIGN.md`, `AI_NOTES.md` and `transcripts/`.

**Grading**: `clean` and `messy` simulator packs, plus hidden checks. Every hidden check is derived from rules written in the brief (section 6 lists them).

---

## 2. Stack and repo layout

The stack follows my starter packs from previous work, trimmed to what this problem needs.

```
callpulse/
├── ASSIGNMENT.md            brief (reference)
├── docker-compose.yml       local Postgres 16 on port 54329
├── simulator/sim.mjs        vendor simulator (unchanged)
├── docs/PLAN.md             this file
├── backend/                 Express 4 + TypeScript + Sequelize/Postgres
│   ├── apis/
│   │   ├── index.ts         boot: connect DB, listen, graceful shutdown
│   │   ├── app.ts           createApp(): middleware, /health, routes, errors
│   │   ├── routes/          webhooks.ts, stats.ts, runs.ts
│   │   ├── controllers/     thin: read req, call service, send response
│   │   ├── services/        ingest, stats, snapshot, live (SSE hub)
│   │   ├── middlewares/     raw-body, verify-signature, request-id, error-handler
│   │   ├── validators/      webhook-event.ts (express-validator), result-validator.ts
│   │   ├── interfaces/      request/response types
│   │   └── utils/           asyncHandler, httpResponse, constants
│   ├── shared/
│   │   ├── config/          env, db, logger
│   │   ├── models/          Run, Event, Call, Agent (Sequelize)
│   │   └── domain/          PURE logic: merge-call, merge-agent, compute-stats
│   ├── scripts/sync-db.ts   applies schema
│   └── tests/               jest: unit (domain), API (supertest), sim fixtures
└── frontend/                Next 16 App Router + Tailwind 4 + shadcn/ui
    ├── app/(Main)/          dashboard page + layout
    ├── components/
    │   ├── ui/              shadcn primitives
    │   ├── shared/          connection-status, backend-status
    │   └── block/dashboard/ stats-tiles, waiting-calls, agents-panel,
    │                        recent-calls, run-selector, sla-alert
    ├── hooks/               useLiveRun (EventSource + query cache), useRunClock
    ├── store/atoms/         jotai: selected run, follow-latest, SLA threshold
    ├── context/             theme, tanstack
    └── utils/               services (axios getData), constants (API paths)
```

**What I deliberately left out of the starters:** Kafka, ClickHouse, Elasticsearch, fluentd, Redis/BullMQ, Stripe and auth. At this scale none of them is needed, and all of them would break "runs locally without creating any account". Section 8 shows where each one comes back at 10k accounts.

---

## 3. Architecture (assignment scale)

```mermaid
flowchart LR
  SIM[Vendor / simulator] -- "POST /webhooks/calls\nX-Signature: sha256=…" --> API
  subgraph API[Express API - single instance]
    RAW[raw-body parser] --> SIG[verify HMAC] --> VAL[validate] --> ING[ingest service]
    ING -- "1 transaction" --> PG[(Postgres)]
    ING -- "after commit" --> BUS[in-process event bus]
    BUS --> HUB[live hub\nthrottled per run]
    STATS[GET /api/stats] --> PG
    SNAP[GET /api/runs/:id/snapshot] --> PG
  end
  HUB -- "SSE: snapshot events" --> FE[Next.js dashboard]
  FE -- "initial load / fallback" --> SNAP
  FE --> RUNS[GET /api/runs]
```

### Why ingestion is synchronous (no queue here)
- The simulator reads `/api/stats` **1.5 s after the last event**. A synchronous write gives read-your-writes for free, with no lag window to reason about.
- One event costs one small transaction (a few milliseconds), well inside the 3 s vendor timeout.
- A queue adds an extra moving part, needs Redis to run locally, and introduces a "200 returned but not yet processed" state that the stats check would expose.
- The scale design (section 8) puts the queue back, together with the guarantees that make it safe.

### Request flow: `POST /webhooks/calls`

```mermaid
sequenceDiagram
  participant V as Vendor
  participant R as Route (raw body)
  participant S as verifySignature
  participant P as parse + validate
  participant I as ingestService
  participant DB as Postgres
  participant H as live hub
  V->>R: POST body bytes
  R->>S: Buffer
  S-->>V: 401 if header missing / bad / mismatch (nothing stored)
  S->>P: verified Buffer
  P-->>V: 400 invalid JSON / missing fields / bad occurred_at
  P-->>V: 202 unknown type (ignored, not stored)
  P->>I: typed event
  I->>DB: BEGIN; INSERT event ON CONFLICT DO NOTHING RETURNING
  alt duplicate event_id
    I-->>V: 200 {duplicate: true}
  else new event
    I->>DB: lock + merge call/agent row, bump run clock; COMMIT
    I->>H: publish(runId)
    I-->>V: 200
  end
```

The middleware order matters, and each step returns as early as it can:
1. **`express.raw({ type: '*/*', limit: '64kb' })`** is mounted on this route only. `express.json()` must never run first, because the HMAC is over the exact bytes received. Bodies over 64 KB get `413`.
2. **Signature before parsing.** An unsigned garbage body gets `401`, not `400`. It's both cheaper and safer: we never parse untrusted input.
3. **Validation** happens next (section 6), then the type check. An unknown type that is otherwise well-formed gets `202 { ignored: true }`.
4. **Ingest** runs in one transaction. The event row and the projection update commit together or not at all.

---

## 4. Data model

The `events` table is the source of truth. The `calls`, `agents` and `runs` tables are **projections** derived from it, and every projection update is **order-independent**, so out-of-order and late events need no special path.

```sql
runs (
  run_id            text primary key,
  first_seen_at     timestamptz not null default now(),  -- wall clock, for the run selector
  last_event_at     timestamptz not null default now(),  -- wall clock, for "follow latest"
  clock_ms          bigint not null,                     -- max(occurred_at) seen: the run's "now"
  event_count       integer not null default 0
)

events (
  run_id            text not null,
  event_id          text not null,
  type              text not null,
  occurred_at_ms    bigint not null,
  call_id           text null,
  agent_id          text null,
  payload           jsonb not null,        -- original body, for audit/replay
  payload_hash      text not null,         -- sha256 of raw body: detects "same id, different body"
  received_at       timestamptz not null default now(),
  primary key (run_id, event_id)           -- THE idempotency guarantee
)

calls (
  run_id, call_id                 primary key,
  queued_at_ms      bigint null,
  answered_at_ms    bigint null,
  ended_at_ms       bigint null,
  end_reason        text null,          -- 'completed' | 'abandoned'
  agent_id          text null,          -- from answered (preferred) or ringing
  from_number       text null,
  queue             text null,
  last_event_ms     bigint not null      -- for "recent calls" ordering
)
index calls (run_id, ended_at_ms desc)

agents (
  run_id, agent_id                primary key,
  name              text null,
  status            text null,          -- null = never sent a status event
  status_at_ms      bigint null,
  status_event_id   text null,          -- tie-breaker for equal occurred_at
  seen_on_call_at_ms bigint null        -- agent appeared via a call event only
)
```

**Decisions:**
- **Timestamps are stored as integer epoch milliseconds (`bigint`).** Wait = `answered − queued` is exact integer arithmetic, so the SLA boundary (`20000 ≤ 20000`, `20001 > 20000`) can't drift through floating point.
- **The idempotency key is `(run_id, event_id)`, not `event_id` alone.** The brief scopes everything by run. If two runs reused an id, a globally unique key would wrongly drop events.
- **The raw payload is kept.** This allows replay and rebuilding projections, and it's what the scale design relies on.
- **Schema:** `sequelize.sync()` through `npm run db:sync` (the same approach as clavis and domainstack). At scale this becomes versioned migrations.

---

## 5. Call and agent state handling

State is **derived from which facts exist**, not from transitions applied in arrival order. Each event contributes facts, merges are commutative, and duplicates are no-ops.

### Call merge (`shared/domain/merge-call.ts`, pure function)
| Event | Effect on the call row |
|---|---|
| `call.queued` | `queued_at = min(existing, new)`, and set `from` / `queue` |
| `call.ringing` | `agent_id` is set only if empty. **Never changes state.** A ringing event that arrives after the call ended is harmless (the `late_after_end` check). |
| `call.answered` | `answered_at = min(existing, new)`, and `agent_id = answered agent` |
| `call.ended` | `ended_at = min(...)`, `end_reason` from the earliest ended event |

Any call event creates the row (upsert), so a call whose `call.queued` never arrived still counts.

### Derived call state
| State | Rule |
|---|---|
| answered | `answered_at IS NOT NULL` (counted whether or not the call has ended) |
| abandoned | `end_reason = 'abandoned' AND answered_at IS NULL` |
| in_progress | answered, and `ended_at IS NULL` |
| waiting | `answered_at IS NULL AND ended_at IS NULL` |
| completed without answered | ended `completed`, but `call.answered` was never received. It counts in `total_calls` only. Logged as an anomaly. |

### Agent merge (`shared/domain/merge-agent.ts`)
- `agent.status_changed` replaces `status` only if `(occurred_at, event_id)` is **greater than** the stored pair. "Latest `occurred_at` wins", and the event-id tie-break makes ties deterministic whatever the arrival order.
- `call.answered` / `call.ringing` with an `agent_id` upserts the agent with `seen_on_call_at` but **does not set a status**. The dashboard shows such an agent as "status unknown". Stats leave it out (the `unannounced_agent` check).
- The name comes from the latest status event.

### Concurrency
In the ingest transaction, the call or agent row is selected `FOR UPDATE`, merged in TypeScript, then written back. **The same pure merge function is used by the database path and by the unit tests**, so there is one implementation of the rules. The simulator sends one event at a time, but a retry can overlap a slow original. The primary key plus the row lock make that safe.

### The run clock
The `runs.clock_ms = max(clock_ms, occurred_at)` upsert runs on every stored event. "How long has this call waited" is `clock_ms − queued_at_ms`, as the brief requires (the simulated clock, not the wall clock).

---

## 6. Requirement → solution → proof

### Webhook contract
| Rule | How | Test |
|---|---|---|
| HMAC-SHA256 of the raw body, `X-Signature: sha256=<hex>` | `express.raw` → `createHmac` over the Buffer → `timingSafeEqual` after a length check. Hex case is ignored. | API tests: valid, wrong secret, tampered body, missing header, header without the `sha256=` prefix, non-hex characters |
| Wrong signature → `401`, nothing stored | Signature middleware runs before any parsing or DB access | Assert the 401 and that the `events` count is unchanged |
| Invalid JSON → `400` | `JSON.parse` in try/catch after the signature check | ✔ |
| JSON that is not an object (array, null, number) → `400` | Validator requires a plain object | ✔ |
| Missing required fields → `400` | Envelope: `event_id`, `run_id`, `type` and `occurred_at` must be non-empty strings. Per known type: `call.*` needs `call_id`. `call.ringing` and `call.answered` need `agent_id`. `call.ended` needs `data.reason` ∈ {completed, abandoned}. `agent.status_changed` needs `agent_id` and `data.status` ∈ {available, on_call, break, offline}. | Table-driven tests for every type and field |
| Unparseable `occurred_at` → `400` | Strict ISO-8601 regex plus `Date.parse` being finite. Rejects `"yesterday"`, `""`, numbers and impossible dates | ✔ |
| Unknown type → `2xx`, ignored | `202 { ignored: true }`, not stored (the envelope must still be valid) | ✔ |
| Duplicate delivery | `INSERT … ON CONFLICT (run_id, event_id) DO NOTHING RETURNING`. Projections are only touched when a row was inserted. The response is `200 { duplicate: true }`. | Same event sent 3× gives identical stats |
| Same `event_id`, different body | First write wins. The `payload_hash` mismatch is logged as a warning. The response is still `200` (it was received). | ✔ |
| Retries / 3 s timeout | Synchronous path takes milliseconds. Idempotency makes retries safe. | Simulator `duplicates` check |
| Late / out of order | Order-independent merges (section 5) | `out_of_order` and `late_after_end` checks, plus shuffled-fixture unit tests |

> **Judgment call:** `call.queued` without `data.from` or `data.queue`. The contract lists them as fields, but they don't affect any metric. Plan: require them, so that "missing required fields" reads literally. This is easy to relax, and DESIGN.md will record it.

### Stats contract (`GET /api/stats?run_id=`)
| Metric | Computation |
|---|---|
| `total_calls` | Count of call rows in the run |
| `answered` | `answered_at` not null |
| `abandoned` | `end_reason='abandoned'` and `answered_at` null |
| `in_progress` | answered and `ended_at` null |
| `waiting` | `answered_at` null and `ended_at` null |
| `avg_wait_seconds` | Mean of `(answered − queued)/1000` over calls with **both** timestamps, rounded to 1 decimal. `0` when there are none. |
| `sla_percent` | `count(both timestamps and wait ≤ 20000 ms) / (answered + abandoned) × 100`, 1 decimal. A call with no `queued` stays in the denominator and is counted as outside SLA. `0` when the denominator is 0. |
| `agents` | Count by `status` over agents whose `status IS NOT NULL`. All four keys are always present. |

- A missing `run_id` gets `400`. An unknown run, or a run with no events, gets **`200` with all zeros** (the `empty_run` check).
- Implementation: load the run's calls and agents, then run the pure `computeStats(calls, agents)`. Runs are small, and a pure function lets us test against the simulator's own expected numbers. At scale this becomes a SQL aggregate or an incrementally maintained counter row (section 8).

### Hidden checks we expect, and how they're covered
Bad or missing signature · invalid JSON · missing fields per type · bad `occurred_at` · unknown type · same id with a different body · missing `call.queued` · tied status timestamps · status event older than the current one arriving last · agent with only call events · completed without answered · empty run · run with only agent events · stats for a never-seen run · large/oversized body · alternative `Content-Type` header · uppercase hex signature · concurrent duplicate retries.

### Test strategy
1. **Domain unit tests**, which are fast and pure, cover `mergeCall`, `mergeAgent` and `computeStats`.
2. **Simulator-driven property tests.** A helper spawns `node -e "import('../simulator/sim.mjs')…build(check, seed)"` to get the exact event plan and expected stats. It folds the events through the pure merge functions and asserts that `computeStats` equals `expected`, **for every check × seeds 1–50** and in shuffled order. This tests the real logic against the grader's own oracle across many unseen seeds.
3. **API tests** (supertest + real Postgres from docker compose) cover the HTTP contract table above.
4. **End-to-end:** in CI, start the API and run `node simulator/sim.mjs --pack all` on several seeds.

---

## 7. Live dashboard: how "live" and "recovers" work

### Snapshot, not deltas
The server always pushes a **full run snapshot**, which is small:

```ts
interface RunSnapshot {
  runId: string;
  clockMs: number;                 // run "now" (latest occurred_at)
  stats: Stats;                    // same shape as /api/stats
  waiting: { callId; from; queue; queuedAtMs }[];      // client computes wait = clockMs - queuedAtMs
  agents: { agentId; name; status | null; statusAtMs }[];
  recent: { callId; outcome; waitMs | null; agentId; endedAtMs }[]; // last 20 ended/answered
  version: number;                 // event_count, monotonic per run
}
```

- **Recovery is correct by construction.** Every message is complete state, so a missed message can't leave the UI wrong. On reconnect the server sends the current snapshot immediately.
- **Transport:** SSE at `GET /api/runs/:runId/stream`.
  - It's plain HTTP, works through proxies, and the browser's `EventSource` reconnects on its own.
  - The client ignores a snapshot whose `version` is lower than the one it holds, so stale messages are dropped.
- **Throttling:** each run's hub coalesces publishes and sends at most one snapshot every 250 ms. A burst of 30 events per second costs 4 snapshot builds, not 30.
- **Heartbeat:** a `:ping` comment every 15 s keeps the host proxy from closing idle streams. A `retry: 2000` hint sets the reconnect delay.
- **Connection status in the UI:** live (green), reconnecting (amber, with the time since the last update), or offline. After 3 failed reconnects the client falls back to polling the snapshot every 3 s, and keeps retrying SSE in the background.
- **TanStack Query** owns the cache. The initial load uses `GET /api/runs/:runId/snapshot`, and each SSE message calls `queryClient.setQueryData`. Components only read from the query cache.

### Dashboard layout
- **Header:** run selector (latest first, from `GET /api/runs`), a "Follow latest run" toggle (on by default: it jumps to a new run when the simulator starts the next check), connection status, and the run clock.
- **Stats tiles:** total, waiting, in progress, answered, abandoned, average wait, SLA %. Agents by status appear as a compact bar.
- **SLA alert:** a banner and a toast when `sla_percent` falls below a threshold (default 80 %, adjustable and stored in jotai and localStorage). It only fires once `answered + abandoned ≥ 5`, to avoid noise early in a run.
- **Waiting calls:** sorted longest-waiting first, with the wait shown as `clockMs − queuedAtMs`. Waits over 20 s are highlighted, since they're breaching the SLA.
- **Agents:** a table with a status badge. "Unknown" is shown for agents seen only on calls.
- **Recent calls:** outcome badge (completed, abandoned, in progress), wait, and agent.
- **Run selection** is mirrored to `?run=` so a view can be shared.

---

## 8. Scaling to 10,000 accounts at 5,000 events/second (SDE 4 design)

This goes in DESIGN.md. It isn't built; it shows how the same rules hold at scale.

### Load profile
- 5,000 events/s ≈ 430 M events/day. At about 0.5 KB per event that's about 2.5 MB/s, and about 215 GB/day of raw events.
- 10k accounts, with perhaps 20–50k supervisor dashboards open at peak.
- Webhook p99 must stay well under the vendor's 3 s timeout, even during database incidents.

```mermaid
flowchart LR
  V[Vendors] --> LB[Load balancer]
  LB --> ING[Ingest API pods\nstateless, autoscaled]
  ING -- "HMAC per account\n(secret cache)" --> ING
  ING -- "produce, acks=all\nkey = account:run" --> K[(Kafka\ncall-events\n48 partitions)]
  K --> PROJ[Projection consumers\nconsumer group]
  PROJ -- "batch upserts" --> PG[(Postgres / Citus\nsharded by account)]
  PROJ -- "publish run changed" --> RPS[(Redis pub/sub)]
  RPS --> GW[SSE gateway pods]
  GW --> D[Dashboards]
  K --> CH[ClickHouse\nhistory and analytics]
  PROJ -- "SLA breach, side jobs" --> BQ[BullMQ\nalerts / AI summaries / replays]
  K -.-> DLQ[(call-events-dlq)]
```

### Kafka for the event stream
- **Why Kafka here and not BullMQ:**
  - Partition-keyed ordering by `(account_id, run_id)` gives one consumer per key, so merges never contend across pods.
  - Throughput: one Redis job per event at 5k/s is costly in BullMQ, while Kafka batches.
  - Replay: projections can be rebuilt from retention after a bug fix.
  - Multiple independent consumer groups: projections, analytics and alerts.
- **When ingest returns `2xx`:** only after the Kafka ack (`acks=all`). The ingest pods only verify, validate and produce, and don't touch the database. If Kafka is unavailable they return `503`, and the vendor's retries absorb the outage. Nothing is acknowledged and then lost.
- **Partitions:** 48 to start, about 100 events/s each. Consumers scale out up to the partition count.

### Projection consumers
- They consume in batches (for example 500 events or 50 ms).
- Dedupe has two layers:
  1. A fast path: Redis `SET NX` on `evt:{account}:{run}:{event_id}` with a 48 h TTL.
  2. The source of truth: `INSERT … ON CONFLICT DO NOTHING RETURNING` on the events table.
- The **same pure `mergeCall` / `mergeAgent` / `computeStats` code** as today runs here. Order independence means there's no watermark or reordering buffer to maintain.
- Commit Kafka offsets only after the database commit, which gives at-least-once delivery. Dedupe makes that effectively once.
- Poison messages go to `call-events-dlq` after N retries, with a BullMQ job to inspect and replay them.

### Storage
- **Postgres:** hot projections (`calls`, `agents`, `runs`, plus a `run_stats` counter row), **sharded by `account_id`** (Citus, or app-level shards). The events table is partitioned by day, holds only the dedupe window plus a few days, and drops old partitions instead of deleting rows.
- **ClickHouse** (already in the stack): full event history, consumed from Kafka, for history and trend views, SLA over time, and anything analytical. The dashboard's live path never queries it.
- **Stats** at scale come from the projection's incrementally maintained `run_stats` row (rebuilt from events if ever in doubt), cached in Redis for 1 s. The rule definitions don't change.

### Realtime fanout
- Consumers publish `run.changed {account, run, version}` to Redis pub/sub. The SSE gateway pods subscribe only to the runs their connected clients are watching, and keep the same 250 ms coalescing.
- About 10k connections per gateway pod means roughly 5 pods for 50k dashboards. Load balancing needs no sticky sessions, since a reconnect just gets a fresh snapshot.
- Self-hosted Pusher/Soketi (used in previous work) is a drop-in alternative for the gateway tier.

### BullMQ for jobs, not the stream
These are things with retries, delays and dedupe by `jobId`:
- **SLA breach notifications** (email or Slack), with `jobId = account:run:breach-window` so a flapping SLA doesn't spam.
- **AI end-of-shift summaries** per account.
- **Replay and backfill jobs**, and DLQ reprocessing.

### Multi-tenancy and security
- The URL carries the tenant: `/webhooks/{account_id}/calls`. Each account has its own secret, stored encrypted and cached in the ingest pod's memory.
- **Secret rotation:** both the current and the previous secret are accepted during a rotation window.
- **Rate limiting** per account at the edge (Redis token bucket), so one noisy tenant can't starve the others.
- **Optional replay protection:** reject `occurred_at` older than N days unless backfilling.
- **Dashboard auth:** JWT tokens scoped by account, the auth pattern from the starter.

### Operations
- Structured JSON logs carrying `requestId`, `account_id`, `run_id` and `event_id`.
- Metrics: ingest rate, 401/400 rates per account, consumer lag, projection latency (from `occurred_at` and from receipt to visible), and SSE connections.
- Alerts on consumer lag above 30 s, on the DLQ rate, and on the 5xx rate.
- Sentry for exceptions.

---

## 9. Step-by-step plan

### Step 2: data model + webhook ingestion
- **Models:** `Run`, `Event`, `Call`, `Agent` (Sequelize, `underscored`, composite primary keys), registered in `shared/models/index.ts`, plus `npm run db:sync`.
- **Middlewares:**
  - `raw-body.ts`: `express.raw`, `*/*`, 64 KB
  - `verify-signature.ts`: HMAC, `timingSafeEqual`, 401
- **Validators:** `webhook-event.ts` (express-validator chains for the envelope and each type, then `validateResult` → 400), plus a JSON-parse guard and strict ISO date checking.
- **Service:** `services/webhooks/ingest-service.ts` runs the transaction: insert the event (`ON CONFLICT DO NOTHING`), upsert the run clock, then merge the call or agent under a row lock.
- **Domain:** `shared/domain/merge-call.ts` and `merge-agent.ts`, both pure.
- **Route:** `POST /webhooks/calls`, through a controller → `ingestService`.
- **Tests:** HMAC and validation contract tests, duplicate tests, and unit tests for the merge functions.
- **Done when:** the simulator gets no "unexpected responses" on `--pack all` (stats may still fail).

### Step 3: stats endpoint + oracle tests
- **Domain:** `shared/domain/compute-stats.ts`, pure.
- **API:** `services/stats/stats-service.ts` and `GET /api/stats` (400 without `run_id`, zeros for an unknown run).
- **Tests:** the simulator-oracle property test (every check × seeds 1–50, plus shuffled order), and edge-case unit tests from section 6.
- **Done when:** `node simulator/sim.mjs --pack all` passes locally on seeds 1, 2, 42 and 1337.

### Step 4: live data feed
- **Endpoints:** `GET /api/runs` (latest first, limit 50), `GET /api/runs/:runId/snapshot` and `GET /api/runs/:runId/stream` (SSE).
- **Services:**
  - `live/event-bus.ts`: an in-process EventEmitter. This is the seam that becomes Redis pub/sub at scale.
  - `live/run-hub.ts`: per-run subscriber set, 250 ms coalescing, heartbeat, cleanup on disconnect.
- **Snapshot service:** builds one shape that both REST and SSE use.
- **Tests:** snapshot shape; SSE sends a snapshot on connect and after an event.

### Step 5: dashboard UI
- `useLiveRun(runId)`: an EventSource that writes into the query cache, with status tracking, a version guard and polling fallback.
- Components from section 7. jotai atoms for the selected run, follow-latest and the SLA threshold.
- **Manual check** with `--rate 3`: kill the backend mid-run and restart it. The UI should show "reconnecting", then recover the correct state.

### Step 6: deploy (free tiers)
- **Postgres:** Neon (free, no card needed). Set `DB_SSL=true`.
- **API:** Render free web service, with build `npm ci && npm run build && npm run db:sync` and start `npm start`. `WEBHOOK_SECRET`, `DATABASE_URL` and `CORS_ORIGINS` are set in the Render dashboard, never in the repo.
- **Cold starts:** Render free instances sleep after 15 minutes idle, and waking takes about 30–60 s, longer than the simulator's 4 attempts (about 13 s). Mitigations:
  1. A keep-alive ping every 10 minutes from a GitHub Actions scheduled workflow hitting `/health` (free, versioned in the repo).
  2. Documented in the README.
  3. The alternative, if Render proves flaky, is Koyeb or a free Oracle VM with PM2 (the production setup from your repos).
- **Dashboard:** Vercel (Next.js), with `NEXT_PUBLIC_API_BASE_URL` set to the Render URL.
- **Done when:** the simulator `--pack all` passes against the production URLs, and the dashboard updates live there.

### Step 7: hardening, CI, observability
- **GitHub Actions CI:** backend typecheck, lint and jest (with a Postgres service); frontend typecheck, lint and build; API booted and the simulator run with `--pack all` on 2 seeds.
- **Edge-case sweep** against section 6's hidden-check list.
- **Logging:** request logs with ingest outcome counts (`accepted`, `duplicate`, `ignored`, `rejected_signature`, `rejected_invalid`). Optionally Sentry, if free and fast to add.

### Step 8: docs and transcripts
- **`README.md`:** prerequisites (Node 22, npm 10, Docker), five commands or fewer, environment variables (names `WEBHOOK_SECRET`), local URLs, tests, honest time spent.
  - Each command is checked on a clean clone before submitting.
  - Five commands is tight with two apps. A root `package.json` with `npm run setup`/`dev` that runs both apps (via `npm --prefix` and `concurrently`) would get under it.
- **`DESIGN.md`** (1–2 pages): sections 3, 4, 5 and 8 condensed, the diagram, three trade-offs (synchronous ingest vs queue; projections plus an event log vs computing from events only; SSE snapshots vs deltas/WebSockets), the cuts, known bugs, and what I'd do with two more days.
- **`AI_NOTES.md`:** tools used, two places where the AI was overruled (for example the starter's 422 → 400, the planned queue → synchronous ingest, and the `uuid` ESM issue), and one part written by hand.
- **`transcripts/`:** full exports of every session, `01-claude-code-….md` and on.

### Step 9 (stretch): AI feature
"Explain this run": the Claude API (`claude-sonnet-5-5`) gets the snapshot and returns a 3-bullet supervisor brief (what's driving abandons, which agent is overloaded). It's behind `ANTHROPIC_API_KEY`, hidden when the key isn't set, so local runs need no account. **It's the first thing cut** if time runs short.

---

## 10. Trade-offs to defend in the walkthrough

1. **Synchronous ingest vs a queue.** Synchronous gives read-your-writes for the stats check and keeps local setup to Postgres only. It costs throughput headroom, and section 8 shows the Kafka design that replaces it.
2. **An event log plus projections vs only computing from events.** Projections keep dashboard and stats reads cheap, while the event log keeps replay and audit possible. The cost is two writes per event, kept consistent by a single transaction.
3. **Full SSE snapshots vs deltas or WebSockets.** Snapshots make recovery trivially correct and the client stateless. They're slightly larger, which is fine because a run's snapshot is a few KB and throttled to 4/s.
4. **Order-independent merges vs a reorder buffer or watermarks.** No buffering delay and no "how long to wait" tuning. The price is that every field's merge rule must be commutative, which is enforced by the shuffled-order tests.
5. **Requiring `data.from` / `data.queue`.** This follows the contract literally. The risk is rejecting a vendor event that a looser reading would accept.

## 11. Cut list (in order, if time runs out)
AI feature → polling fallback → SLA threshold UI (keep a fixed 80 %) → agent status bar → CI simulator job (keep unit tests). **Never cut:** contract correctness, tests for the stats rules, deployment, README accuracy.

## 12. Time tracking
The brief's time-box is 2 hours. Planning and scaffolding time is logged per step here, and the honest total goes in the README.

| Step | Time |
|---|---|
| 0–1 | ~… |
