# CallPulse: plan of action

Living plan for the live call center dashboard take-home (`ASSIGNMENT.md`). Each step ends in its own commit and is approved before the next starts.

Companion doc: **[`SIMULATION.md`](SIMULATION.md)** traces events through this architecture row by row, across 24 scenarios and edge cases.

| # | Step | Status |
|---|---|---|
| 0 | Repo setup | ✅ Done |
| 1 | Base starters (backend + frontend) | ✅ Done |
| 2 | Multi-tenant data model + migrations + webhook ingestion | ✅ Done |
| 3 | Projector (Postgres queue) + stats endpoint + tests | ✅ Done |
| 4 | Live data feed (snapshot + SSE) | ✅ Done |
| 5 | Dashboard UI | ✅ Done |
| 6 | Deploy (Render + Neon + Vercel) | ⏳ Next |
| 7 | Hardening, CI, observability | ⬜ |
| 8 | Docs and transcripts | ⬜ |
| 9 | Stretch: AI feature | ⬜ optional |

---

## 1. The assignment in plain terms

In a call center, callers wait in a queue until an agent answers. Each call ends either **completed**, or **abandoned** (the caller hung up while still waiting). Agents move between `available`, `on_call`, `break` and `offline`. A telephony vendor (the simulator) reports each of these moments to our server as a **signed webhook**.

We build:
1. **`POST /webhooks/calls`**: accept genuine events, and reject fakes and malformed ones with exactly the status codes the contract asks for.
2. **`GET /api/stats?run_id=`**: exact counts and metrics per run, checked automatically.
3. **A live dashboard**: waiting calls with how long each has waited, agents and their status, the metrics, and recent calls. It updates without a refresh and recovers after losing its connection.
4. **A public deployment**, plus README, DESIGN, AI_NOTES and transcripts.

**The catch:** the vendor misbehaves on purpose. It sends duplicates, events out of order, late events and forged requests, and the numbers must stay correct anyway.

---

## 2. Stack and repo layout

The stack follows my starter packs from previous work, trimmed to what this problem needs:
- **Infrastructure:** Postgres is the only piece. It is the database **and** the queue (section 3).
- **Left out:** Redis/BullMQ, Kafka, ClickHouse, Elasticsearch, fluentd, Stripe and auth. Section 11 shows where each comes back at scale.

```
callpulse/
├── ASSIGNMENT.md
├── docker-compose.yml          Postgres 16 (local, no accounts)
├── simulator/sim.mjs           vendor simulator (unchanged)
├── docs/PLAN.md, SIMULATION.md
├── backend/                    Express 4 + TypeScript + Sequelize/Postgres
│   ├── apis/
│   │   ├── index.ts            boot: DB, HTTP server, projector, graceful shutdown
│   │   ├── app.ts              createApp(): middleware, /health, routes, errors
│   │   ├── routes/             webhooks.ts, stats.ts, runs.ts
│   │   ├── controllers/        thin: read req → service → response
│   │   ├── services/           webhooks/ingest-service, stats/stats-service,
│   │   │                       runs/snapshot-service, live/run-hub (SSE)
│   │   ├── middlewares/        webhook-body, webhook-account, webhook-signature,
│   │   │                       request-id, error-handler
│   │   ├── validators/         result-validator.ts (express-validator, for query params)
│   │   └── utils/              asyncHandler, httpResponse, constants
│   ├── migrations/             001_initial_schema.sql, … (numbered, forward-only)
│   ├── shared/
│   │   ├── config/             env, db, logger
│   │   ├── db/                 migrate.ts (runner with an advisory lock)
│   │   ├── models/             Account, Run, Event, Call, Agent, WebhookLog
│   │   ├── interfaces/         webhook-event, event-store, … (the swap points)
│   │   ├── domain/             PURE: parse-webhook-event, verify-signature,
│   │   │                       merge-call, merge-agent, compute-stats
│   │   └── services/           accounts (secret lookup), event-store (Postgres),
│   │                           projector-signal, projection-service, live-bus
│   ├── workers/
│   │   ├── projector.ts        Postgres queue consumer (SKIP LOCKED loop)
│   │   └── retention.ts        daily webhook_logs cleanup
│   ├── scripts/migrate.ts      npm run db:migrate
│   └── tests/                  unit (domain), API (supertest + Postgres), sim oracle
└── frontend/                   Next 16 + Tailwind 4 + shadcn/ui + TanStack Query + jotai
    ├── app/(Main)/             dashboard page + layout
    ├── components/block/dashboard/  stats-tiles, waiting-calls, agents-panel,
    │                                recent-calls, run-selector, sla-alert, delivery-health
    ├── components/shared/      connection-status
    ├── hooks/                  useLiveRun (EventSource → query cache)
    ├── store/atoms/            selected run, follow-latest, SLA threshold
    └── utils/                  services (axios getData), constants
```

---

## 3. Architecture: verify and persist synchronously, project asynchronously through a Postgres queue

### Options considered
| Option | Before the `2xx` (sync) | After the `2xx` (async) | Verdict |
|---|---|---|---|
| A. No queue | verify → validate → save → project | – | Simplest, but projection runs inside the request |
| B1. Persist, then BullMQ | verify → validate → save | Redis job → project | A second store creates a **dual-write gap** (commit succeeds, enqueue fails), which needs a sweeper to repair |
| **B2. Persist, Postgres as the queue** | **verify → validate → save (the row *is* the job)** | **projector claims pending rows → project** | **Chosen** |
| C. Queue first (as in previous work) | verify → validate → enqueue | save + project | Redis would be the only copy of an acknowledged event |

**Why B2:**
- **The status code has to be decided synchronously.** `401`, `400` and `2xx` are part of the contract, so verification and validation always run before we respond.
- **Accepting and enqueuing is one atomic commit.** The `events` row is both the durable record and the job (`processed_at IS NULL` = pending), so an event can't be stored without being queued.
- **Projection is asynchronous, retried and exactly once.** A projector claims rows with `FOR UPDATE SKIP LOCKED`, and a `processed_at` flag makes it exactly once.
- **Catch-up on read keeps stats exact.** The grader reads stats 1.5 s after the last event. The stats and snapshot endpoints first project that run's pending events inline.
- **No extra infrastructure.** Locally that's one container, and production is Neon plus Render.
- **The same pattern scales.** It's the transactional-inbox design that pg-boss, graphile-worker and Rails' Solid Queue use. At 5k events/s the durable accept moves to Kafka (section 11).

### Component diagram
```mermaid
flowchart LR
  SIM[Vendor / simulator] -- "POST /webhooks/calls<br/>X-Signature" --> ING
  subgraph API[API process]
    ING[Ingest: raw body, HMAC,<br/>validate, persist] -- "1 transaction:<br/>event row = job" --> PG[(Postgres)]
    ING -- "after commit: kick" --> PJ[Projector loop<br/>SKIP LOCKED]
    PJ -- "claim pending, applyEvent" --> PG
    PJ -- "run changed" --> BUS[live bus]
    BUS --> HUB[SSE run hub<br/>250 ms coalescing]
    ST[GET /api/stats] -- "catch-up, then read" --> PG
    SN[GET /api/runs/:id/snapshot] -- "catch-up, then read" --> PG
  end
  HUB -- "SSE snapshots" --> FE[Next.js dashboard]
  FE --> SN
```

### Ingest flow (synchronous)
```mermaid
sequenceDiagram
  participant V as Vendor
  participant A as API (ingest)
  participant DB as Postgres
  participant P as Projector
  V->>A: POST raw body + X-Signature
  A->>A: HMAC over raw bytes
  alt bad or missing signature
    A->>DB: insert webhook_logs (rejected_signature)
    A-->>V: 401
  end
  A->>A: JSON.parse, validate envelope
  alt malformed
    A->>DB: insert webhook_logs (rejected_invalid)
    A-->>V: 400
  end
  alt unknown type
    A->>DB: insert webhook_logs (ignored_unknown_type)
    A-->>V: 202
  end
  A->>A: validate type-specific fields (400 if missing)
  A->>DB: BEGIN, insert run if new, insert event ON CONFLICT DO NOTHING
  A->>DB: update run clock and count, insert webhook_logs, COMMIT
  alt new event
    A-->>V: 200 accepted
    A->>P: kick (in memory)
  else duplicate
    A-->>V: 200 duplicate
  end
```

### Projection flow (asynchronous)
```mermaid
sequenceDiagram
  participant P as Projector (or catch-up)
  participant DB as Postgres
  participant B as Live bus
  P->>DB: BEGIN, claim 1 pending event FOR UPDATE SKIP LOCKED
  P->>DB: lock call row, then agent row (fixed order)
  P->>P: mergeCall / mergeAgent (pure functions)
  P->>DB: write rows, run.version + 1, event.processed_at = now
  P->>DB: COMMIT
  P->>B: publish run changed
```

### Two ways into `applyEvent`, both idempotent
1. **The projector loop.** It drains pending events, oldest first, **one transaction per event** (so it holds at most one call row and one agent row, and can't deadlock).
   - **What wakes it:**
     - an in-memory `kick()` after every accepted event, so latency is milliseconds
     - one drain at startup, which recovers anything a crash left pending
     - a safety poll every 5 s, but **only after traffic in the last 10 minutes**. When idle, Neon can suspend.
   - **On failure:** the event gets `process_attempts + 1`, `last_error`, and an exponential `next_attempt_at`. After 5 failures it is quarantined (scenario S16).
2. **Catch-up on read.** `/api/stats` and the snapshot first apply that run's pending events by id, using `FOR UPDATE` *without* `SKIP LOCKED`. If the projector is holding an event, catch-up waits for it to commit, sees `processed_at`, and moves on. That way the read always includes every event that got a `2xx`.

**Exactly once:** both paths lock the event row and check `processed_at` inside the transaction.

**More than one instance:** `SKIP LOCKED` already makes parallel projectors safe. Only `kick()` and the live bus would move to Postgres `LISTEN/NOTIFY`. That isn't built, since one instance is enough here.

---

## 4. Webhook contract → what we store

Checked field by field against `ASSIGNMENT.md`:

| Contract field | Present on | Validation | Stored in |
|---|---|---|---|
| *(account)* | URL path | `/webhooks/calls` → account `default`. `/webhooks/:accountId/calls` → that account, which must exist and have a secret, else `401 unknown_account` | `account_id` on every table, the first column of every key |
| `event_id` | all | required, non-empty string, ≤ 255 chars | `events.event_id` (dedupe key together with `account_id` and `run_id`) |
| `run_id` | all | required, non-empty string, ≤ 255 chars | `runs.run_id` and the `run_id` column of every table |
| `type` | all | required string. An unknown type gets `202` and is ignored | `events.type` |
| `occurred_at` | all | required ISO-8601 date-time **with a timezone** (`Z` or `±hh:mm`). It must parse **and** round-trip: V8 turns `2026-02-30` into 2 March, and reads zone-less times as server-local time, so both are rejected | `events.occurred_at_ms` and the per-fact `*_at_ms` columns |
| `call_id` | `call.*` | required for `call.*` | `events.call_id`, `calls.call_id` |
| `agent_id` | `call.ringing`, `call.answered`, `agent.status_changed` | required for those three types | `events.agent_id`, `calls.agent_id`, `agents.agent_id` |
| `data.from` | `call.queued` | required string (judgment call, section 13) | `calls.from_number` |
| `data.queue` | `call.queued` | required string (judgment call) | `calls.queue` |
| `data.reason` | `call.ended` | required, one of {completed, abandoned} | `calls.end_reason` |
| `data.status` | `agent.status_changed` | required, one of {available, on_call, break, offline} | `agents.status` |
| `data.name` | `agent.status_changed` | optional string | `agents.name` |
| `data` (the object itself) | all | **optional.** The contract's example shows `"data": {}`, but the simulator leaves `data` out on ringing and answered. If present, it must be an object | inside `events.payload` |
| extra unknown fields | any | ignored | kept in `events.payload` only |

How the contract's rules map to storage:
- **"Reject a wrong signature with `401` and do not store the event"**: no `events` row and **no body anywhere**. `webhook_logs` keeps metadata plus a SHA-256 hash of the body.
- **"Malformed bodies get `400` and are not stored"**: same as above. No event row and no body excerpt.
- **"The same event may be delivered more than once"**: `UNIQUE (account_id, run_id, event_id)`.
- **"Agent ids are unique to a run"**: the agent primary key is `(account_id, run_id, agent_id)`.
- **"Treat the latest `occurred_at` you have seen in the run as the current time"**: `runs.clock_ms`.

---

## 5. Data model

### Relationships
```mermaid
erDiagram
  ACCOUNTS ||--o{ RUNS : "owns"
  RUNS ||--o{ EVENTS : "contains"
  RUNS ||--o{ CALLS : "has"
  RUNS ||--o{ AGENTS : "has"
  EVENTS |o--o{ WEBHOOK_LOGS : "delivery attempts"
  CALLS }o..o| AGENTS : "answered by (logical)"
```

- **`runs` → `accounts`**: a real foreign key. A webhook for an account that doesn't exist is rejected before anything is written.
- **`events`, `calls`, `agents` → `runs`**: real composite foreign keys on `(account_id, run_id)`. The run row is created first, in the same transaction.
- **`webhook_logs.event_pk` → `events.id`**: a nullable foreign key, set only for `accepted` and `duplicate` deliveries.
  - `webhook_logs.run_id` is deliberately **not** a foreign key. A rejected request can name a run that never existed, and it still has to be logged.
- **`calls.agent_id` → `agents`**: a logical link only. A call can be answered by an agent that never sent a status event (the `unannounced_agent` check). A foreign key would force us to invent agent rows or reject valid events.

### Why `account_id` is in every key
A customer account is one call center company using the product (the brief's scale target is 10,000 of them). Without an account key:
- Ids from different customers collide. The contract's own example uses `agent_id: "a2"`, which isn't globally unique.
- Every customer would share one signing secret.
- There's nothing to isolate data, rate-limit or shard on.

Today every request maps to account `default`, so the contract and the simulator are unaffected. Making it multi-tenant is a matter of adding accounts, not changing keys.

### `accounts`: one row per customer
| Column | Type | Why |
|---|---|---|
| `account_id` | text PK, `CHECK (~ '^[a-z0-9][a-z0-9_-]{0,62}$')` | Tenant key and URL segment. The format check keeps it safe in URLs and logs |
| `name` | text | Display name |
| `webhook_secret` | text null | Per-account HMAC secret. Null for `default`, which uses the `WEBHOOK_SECRET` env var, so the secret never sits in the database or the repo. At scale it moves to a KMS-encrypted column or a secrets manager |
| `created_at`, `updated_at` | timestamptz | |

The migration seeds `('default', 'Default account', NULL)`.

### `runs`: one row per simulator run
| Column | Type | Why |
|---|---|---|
| `account_id`, `run_id` | PK | A run belongs to one account. Everything below is scoped by both |
| `clock_ms` | bigint not null | `GREATEST` of every `occurred_at` seen. The contract's "current time" for wait timers. It never moves backwards |
| `event_count` | int not null | Distinct events stored, incremented at ingest |
| `version` | int not null | Projected events applied. Used as the snapshot version, so the dashboard can drop stale pushes |
| `first_seen_at` | timestamptz | Wall clock. Sorts the run selector |
| `last_event_at` | timestamptz | Wall clock. Drives "follow latest run" |

### `events`: the durable inbox **and** the queue
| Column | Type | Why |
|---|---|---|
| `id` | bigserial PK | Queue order (oldest first). Also the target of the `webhook_logs` foreign key |
| `account_id`, `run_id` | FK → runs | Scope |
| `event_id` | text | Vendor id. **`UNIQUE (account_id, run_id, event_id)`** is the duplicate guard |
| `type` | text | Selects the merge rule |
| `occurred_at_ms` | bigint | Vendor time as integer milliseconds, so wait arithmetic and the 20 s boundary are exact |
| `call_id`, `agent_id` | text null | Indexed copies, so queries don't dig into JSON |
| `payload` | jsonb | The full parsed body: for audit, replay and rebuilding projections |
| `payload_hash` | char(64) | SHA-256 of the raw body. Detects the same `event_id` arriving with a different body |
| `received_at` | timestamptz | When we received it. Compared with `occurred_at`, it shows how late the vendor is |
| `processed_at` | timestamptz null | **The queue state.** Null means pending. The exactly-once flag |
| `process_attempts` | smallint default 0 | Failed projection attempts. Quarantined at 5 |
| `next_attempt_at` | timestamptz null | Backoff time, so a failing event doesn't hot-loop or block the others |
| `last_error` | text null | Why the last attempt failed |

Indexes:
- `UNIQUE (account_id, run_id, event_id)`
- partial `(id) WHERE processed_at IS NULL`, for the projector's claim
- partial `(account_id, run_id, id) WHERE processed_at IS NULL`, for catch-up

Both partial indexes contain only pending rows, so they stay tiny.

### `calls`: current facts per call
| Column | Type | Why |
|---|---|---|
| `account_id`, `run_id`, `call_id` | PK | One row per call. `total_calls` = row count |
| `queued_at_ms`, `queued_event_id` | bigint, text null | From `call.queued`. The earliest wins; the event id breaks ties. Null means the call has no wait time and counts as outside the SLA |
| `from_number`, `queue` | text null | Taken from the winning queued event. Shown in the waiting list |
| `ringing_at_ms`, `ringing_agent_id` | bigint, text null | **Display only.** They never affect state, which is why a late ringing event is harmless |
| `answered_at_ms`, `answered_event_id` | bigint, text null | Not null means **answered**. The earliest answer wins |
| `agent_id` | text null | The agent on the winning answered event |
| `ended_at_ms`, `ended_event_id` | bigint, text null | Not null means ended. The earliest end wins |
| `end_reason` | text null | From the winning ended event. Abandoned means `'abandoned'` **and** never answered |
| `last_event_ms` | bigint | Highest `occurred_at` on the call. Orders "recent calls" |
| `created_at`, `updated_at` | timestamptz | Starter convention |

**Why store the winning event ids:** when two events give the same fact (two `call.ended` with different reasons, or two answers by different agents), the smallest `(occurred_at, event_id)` pair wins. Storing the id makes that comparison possible, so the result never depends on arrival order.

### `agents`: current status per agent
| Column | Type | Why |
|---|---|---|
| `account_id`, `run_id`, `agent_id` | PK | Agent ids are unique only within a run |
| `name` | text null | From the winning status event |
| `status` | text null | Null means the agent has never sent a status event. Such agents are **excluded from stats** and shown as "unknown" |
| `status_at_ms`, `status_event_id` | bigint, text null | The latest `(occurred_at, event_id)` wins. The id breaks ties deterministically |
| `first_seen_ms` | bigint | The earliest event naming this agent, including call events |
| `created_at`, `updated_at` | timestamptz | Starter convention |

### `webhook_logs`: every delivery attempt, whatever the outcome
| Column | Type | Why |
|---|---|---|
| `id` | bigserial PK | |
| `request_id` | uuid | Matches the `x-request-id` header and the app logs, for end-to-end tracing |
| `received_at` | timestamptz | |
| `outcome` | enum | `accepted`, `duplicate`, `ignored_unknown_type`, `rejected_signature`, `rejected_invalid`, `error` |
| `http_status` | smallint | What we answered: 200, 202, 400, 401, 413 or 503 |
| `reason` | text null | `unknown_account`, `missing_signature`, `malformed_signature`, `signature_mismatch`, `invalid_json`, `not_an_object`, `missing_field:call_id`, `invalid_value:data.status`, `bad_occurred_at`, `payload_too_large`, … |
| `account_id` | text null | From the URL. Null only when the URL named an account that doesn't exist (no foreign key, so that attempt can still be logged) |
| `run_id`, `event_id`, `event_type` | text null | Whatever could be read, even from a rejected body. Groups retries of the same event |
| `event_pk` | bigint FK → events.id, null | Links an accepted or duplicate attempt to the stored event |
| `payload_conflict` | boolean | A duplicate whose body hash differs from the stored one |
| `body_sha256` | char(64) | Fingerprint of what was sent: proof without storing the body |
| `body_bytes` | int | Size |
| `source_ip`, `user_agent` | text | Who sent it |
| `duration_ms` | int | Our response time, to compare against the vendor's 3 s timeout |

How it's written:
- **No body and no excerpt.** The contract says rejected events are not stored.
- **Accepted and duplicate** deliveries are logged inside the ingest transaction.
- **Rejections** get their own insert. If that insert fails, the error is caught and written to stdout, and it **never changes the response**.
- **Retention:** a daily timer (`workers/retention.ts`) deletes rows older than `LOG_RETENTION_DAYS` (14).

### Lock order (prevents deadlocks)
Every transaction takes row locks in the order **event → call → agent → run**, at most one of each:
- **Ingest** inserts a brand-new event row (invisible to everyone else until commit). Its `ON CONFLICT DO NOTHING` doesn't wait on committed rows that are locked, and it updates `runs` last.
- **Projection** locks event, then call, then agent, then run.

If Postgres ever reported a deadlock, the transaction would roll back and be retried. The design avoids that path.

### Schema management: numbered SQL migrations
- **Files:** `backend/migrations/NNN_name.sql`, forward-only.
- **Runner:** `npm run db:migrate` runs `shared/db/migrate.ts`.
  - Applies each file that isn't recorded in `schema_migrations`, one transaction per file.
  - Holds a Postgres advisory lock, so two instances starting together can't both migrate.
- **On start:** `MIGRATE_ON_START=true` runs it at boot (used locally and on Render).
- **Why not `sequelize.sync()`** (the starters' approach): this schema relies on composite primary and foreign keys, partial indexes and `CHECK` constraints. `sync()` can't express all of these reliably, and `alter: true` is unsafe in production. A follow-up schema change is then just a new numbered file.
- **Sequelize models** mirror the tables for typed queries. They are never used to create the schema.

---

## 6. State handling: facts, not transitions

State is **derived from which facts exist**. Every merge is commutative ("earliest wins" or "latest wins", with the event id as the tie-breaker), so arrival order never matters and re-applying an event changes nothing.

| Event | Effect |
|---|---|
| `call.queued` | Sets the queued fact (plus from and queue) when its `(occurred_at, event_id)` is smaller than the stored one |
| `call.ringing` | Sets the ringing fact (earliest wins). **Never changes state.** Records the agent's `first_seen_ms` |
| `call.answered` | Sets the answered fact (earliest wins) plus `agent_id`. Records the agent's `first_seen_ms` |
| `call.ended` | Sets the ended fact (earliest wins) plus `end_reason` |
| `agent.status_changed` | Replaces status and name when its `(occurred_at, event_id)` is **larger** than the stored pair |

- **Any call event creates the call row** (an upsert), so a call whose `call.queued` never arrived still counts.
- **The run clock** is `GREATEST(clock_ms, occurred_at_ms)`, updated at ingest.

| Derived state | Rule |
|---|---|
| answered | `answered_at_ms IS NOT NULL` (whether or not the call has ended) |
| abandoned | `end_reason = 'abandoned' AND answered_at_ms IS NULL` |
| in_progress | answered and `ended_at_ms IS NULL` |
| waiting | `answered_at_ms IS NULL AND ended_at_ms IS NULL` |
| anomaly | ended `completed` but never answered. Counts in `total_calls` only, and is logged |

---

## 7. Queue design (Postgres as the queue)

| Item | Choice | Why |
|---|---|---|
| Queue | `events WHERE processed_at IS NULL` | Accepting and enqueuing is one commit: no dual-write gap and no sweeper |
| Claim | `SELECT … ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED`, filtered to `process_attempts < 5 AND (next_attempt_at IS NULL OR next_attempt_at <= now())` | Parallel projectors never collide, and a backing-off event doesn't block the ones behind it |
| Unit of work | one transaction per event | At most one call row and one agent row locked at a time, so no deadlocks. Volume here is low |
| Wake-up | in-process `kick()` after an accepted commit, a drain at startup, a 5 s safety poll only after recent traffic | Millisecond latency when busy. Neon can suspend when idle |
| Retries | exponential `next_attempt_at` (1 s, 2 s, 4 s, 8 s), quarantined after 5 attempts with `last_error` kept | A poison event can't block the queue or crash the loop |
| Ordering | oldest first, but correctness doesn't depend on order | Merges are commutative |
| Catch-up on read | stats and snapshot apply the run's pending events first (`FOR UPDATE`, no skip) | Exact stats regardless of projector lag |
| Process model | the projector runs in the API process (`PROJECTOR_ENABLED=true`) | Render's free tier has no background workers |
| Shutdown | stop claiming, finish the in-flight transaction, close the pool | Starter-style graceful shutdown |
| Visibility | `pipeline: { pending, quarantined, oldestPendingMs }` in every snapshot, shown on the dashboard | Replaces Bull Board |
| Live bus | in-process EventEmitter (`run.changed`). It becomes `LISTEN/NOTIFY` with more than one instance | Same interface either way |

---

## 7b. Extension points for follow-ups

Each part that changes as the system grows sits behind a small interface, so a follow-up swaps one implementation instead of rewriting callers.

| Interface (`shared/interfaces`) | Today | Likely follow-up | What stays untouched |
|---|---|---|---|
| `EventStore.append(event, log)` → `accepted` or `duplicate` | Postgres: one transaction (run, event, log) | Kafka producer (durable accept), with Postgres fed by a consumer | controller, validation, signature, responses |
| `AccountDirectory.getWebhookSecret(accountId)` | `default` → env var, others → `accounts` table (cached 60 s) | Secrets manager or KMS, rotation with two active secrets | signature check |
| `ProjectorSignal.kick(accountId, runId)` | in-process EventEmitter | Postgres `LISTEN/NOTIFY` (several instances), then Kafka | ingest |
| `projection-service.applyEvent` + pure `merge*` | called by the projector and by catch-up | called by a Kafka consumer, in batches | all state rules and tests |
| `LiveBus` (step 4) | in-process emitter | Redis pub/sub or Soketi | SSE hub, dashboard |
| Routes | `/webhooks/calls` (default account), `/webhooks/:accountId/calls` | per-account auth on the read APIs (JWT scoped to an account, starter pattern) | handlers already take `accountId` |

Read endpoints take an optional `account_id` query parameter (default `default`), so the dashboard and stats already pass the tenant through every layer.

## 8. Requirement → solution → proof

### Webhook contract
| Rule | How | Test |
|---|---|---|
| HMAC-SHA256 of the raw body | `express.raw({ type: '*/*', limit: '64kb' })` on this route only → `createHmac` → `timingSafeEqual` after a length check. The header must match `sha256=<64 hex>`, in any case | valid, wrong secret, tampered body, missing header, no prefix, non-hex, uppercase hex, duplicate header |
| Wrong signature → `401`, not stored | Checked before parsing. The log row holds metadata only | Events count unchanged; the log row has no body |
| Invalid JSON, or JSON that isn't an object → `400` | Parse guard after the signature check | ✔ |
| Missing required fields → `400` | Envelope first, then per-type fields (section 4). A pure `parseWebhookEvent(buffer)` returns machine-readable reasons (`missing_field:call_id`). It runs on the raw buffer after the HMAC check, so express-validator (which works on `req.body`) isn't used here, though it stays for query parameters | Table-driven: every type × every field |
| Unparseable `occurred_at` → `400` | Strict ISO regex, finite `Date.parse`, and a round-trip check | `"yesterday"`, `""`, `1700000000`, `2026-02-30T…` |
| Unknown type → `2xx`, ignored | A valid envelope with an unknown type gets `202` and no event row | ✔ |
| Duplicates | `ON CONFLICT DO NOTHING`. Only a new row becomes a job. Responds `200 duplicate` | Three deliveries give identical stats |
| Same id, different body | First write wins; `payload_conflict=true` in the log | ✔ |
| 3 s timeout and retries | One short transaction. `statement_timeout` 2 s and pool acquire 2 s, so we answer `503` before the vendor gives up | ✔ |
| Out of order or late | Commutative merges (section 6) | `out_of_order`, `late_after_end`, shuffled oracle tests |

### Stats contract
| Metric | Computation (over projections, after catch-up) |
|---|---|
| `total_calls` | Call rows in the run |
| `answered` | `answered_at_ms` not null |
| `abandoned` | `end_reason='abandoned'` and not answered |
| `in_progress` | Answered and not ended |
| `waiting` | Not answered and not ended |
| `avg_wait_seconds` | Mean of `(answered − queued)/1000` over calls with both facts, 1 decimal. `0` when there are none |
| `sla_percent` | `count(both facts and wait ≤ 20000 ms) / (answered + abandoned) × 100`, 1 decimal. `0` when the denominator is 0. A call with no queued fact stays in the denominator. The comparison is on integer milliseconds, **before any rounding** |
| `agents` | Count by status, where status is not null. All four keys are always present |

A missing `run_id` gets `400`. An unknown or empty run gets `200` with all zeros.

### Test strategy
1. **Domain unit tests** for `mergeCall`, `mergeAgent` and `computeStats`, which are pure functions.
2. **Simulator oracle tests.** A helper spawns `node -e "import('../simulator/sim.mjs')…build(check, seed)"` to get the exact event plan and the expected stats. It folds the events through the merges, both in delivered order **and** in random shuffles, and asserts the result equals the expected stats. This runs for **every check × seeds 1–50**.
3. **API tests** (supertest + real Postgres) cover the contract table and the SIMULATION.md scenarios that need the database: duplicates racing, catch-up, quarantine, and Postgres being unavailable.
4. **End-to-end in CI:** `node simulator/sim.mjs --pack all` on 2 seeds.

---

## 9. Live dashboard

### Snapshots, not deltas
The server always sends the full run state:
  ```ts
  interface RunSnapshot {
    runId: string; version: number; clockMs: number; stats: Stats;
    waiting: { callId: string; from: string | null; queue: string | null; queuedAtMs: number | null; ringingAgentId: string | null }[];
    agents: { agentId: string; name: string | null; status: string | null; statusAtMs: number | null }[];
    recent: { callId: string; outcome: 'completed' | 'abandoned' | 'in_progress' | 'anomaly'; waitMs: number | null; agentId: string | null; lastEventMs: number }[];
    delivery: { accepted: number; duplicate: number; ignored: number; rejectedSignature: number; rejectedInvalid: number };
    pipeline: { pending: number; quarantined: number; oldestPendingMs: number | null };
  }
  ```

### Transport: SSE at `GET /api/runs/:runId/stream`
- A snapshot is sent on connect and after every `run.changed`, coalesced to at most one every 250 ms per run.
- A `:ping` heartbeat every 15 s, and a `retry: 2000` reconnect hint.

### Recovery
- The browser's `EventSource` reconnects on its own, and the first message after a reconnect is the full current state.
- The client drops any snapshot whose `version` is lower than the one it holds.
- After 3 failed reconnects it polls the snapshot every 3 s, while still retrying SSE.

### UI
- **Header:** run selector, a "follow latest" toggle, connection status, the run clock.
- **Metrics:** stats tiles, plus an SLA alert (default threshold 80 %, active once at least 5 calls have been answered or abandoned).
- **Waiting calls:** wait is `clockMs − queuedAtMs`, highlighted once it passes 20 s.
- **Agents:** a status badge, or "unknown".
- **Recent calls.**
- **Delivery and pipeline health strip.**

---

## 10. Simulation

**[`SIMULATION.md`](SIMULATION.md)** contains:
- a full row-by-row trace of one call's lifecycle, with the SQL that runs and the timings;
- 23 more scenarios (duplicates, ordering, signatures, malformed bodies, crashes, poison events, database outages, cold starts, reconnects and contradictory events), each showing the HTTP response, rows before and after, what the projector does, and the resulting stats.

---

## 11. Scaling to 10,000 accounts at 5,000 events/second

The design keeps the same shape (**durable accept → async projection → exactly once through idempotency → catch-up on read**), with each part replaced by a component built for the load.

```mermaid
flowchart LR
  V[Vendors] --> LB[Load balancer]
  LB --> ING[Ingest pods<br/>stateless, autoscaled]
  ING -- "produce acks=all<br/>key account+run" --> K[(Kafka call-events<br/>48 partitions)]
  K --> PROJ[Projection consumers]
  PROJ -- "batch upserts" --> PG[(Postgres / Citus<br/>sharded by account)]
  PROJ -- "run changed" --> RPS[(Redis pub/sub)]
  RPS --> GW[SSE gateway pods]
  GW --> D[Dashboards]
  K --> CH[ClickHouse history]
  PROJ -- "alerts, summaries, replays" --> BQ[BullMQ jobs]
  K -.-> DLQ[(call-events-dlq)]
```

| Assignment | At scale | Why it changes |
|---|---|---|
| The `events` insert is the durable accept **and** the queue | **A Kafka produce (`acks=all`) is the durable accept.** Ingest pods never touch the database | At 5k inserts/s plus constant `processed_at` updates, the Postgres queue suffers row churn and vacuum load. Kafka appends to disk in batches, buffers hours of backlog, replays, and lets several consumer groups read the same log |
| Projector (`SKIP LOCKED` loop) | A Kafka consumer group, batched (500 events or 50 ms). Offsets are committed after the database commit | Same at-least-once delivery plus idempotent merges |
| `UNIQUE (run_id, event_id)` | Redis `SET NX` with a 48 h TTL as a fast path, with the database unique key as the source of truth | Cheap dedupe before the database |
| Catch-up on read | Consumer lag is the health signal. Stats come from a `run_stats` row kept up to date, cached for 1 s | |
| One Postgres | Citus or application-level shards by `account_id`. `events` partitioned by day and dropped after the dedupe window | |
| `webhook_logs` | ClickHouse (already in the stack) | High-volume, append-only, analytical |
| In-process live bus | Redis pub/sub → SSE gateway pods (~10k connections each), or self-hosted Soketi/Pusher as in previous work | Fan-out across many pods |
| (no job queue needed) | **BullMQ + Redis for jobs**: SLA breach alerts (`jobId = account:run:window`), AI summaries, DLQ replays, retention | Your existing split: Kafka for streams, BullMQ for jobs |
| One shared secret | A per-account secret in `/webhooks/{account_id}/calls`, two secrets accepted during rotation, a per-account token-bucket rate limit | Multi-tenancy |

**Why not BullMQ for the stream at this scale:**
- **Throughput:** each job takes several Redis operations, all landing on one single-threaded Redis node.
- **Sharding:** a single queue can't be spread across Redis Cluster shards.
- **Outages:** the backlog sits in RAM. Ten minutes at 5k/s is about 3 GB.
- **Replay:** completed jobs are deleted.
- **Fan-out:** each consumer needs its own copy of every event.

**Operations:**
- **Logs:** JSON lines carrying `requestId`, `account_id`, `run_id` and `event_id`.
- **Metrics:** ingest rate, 401/400 rate per account, consumer lag, projection latency, SSE connections.
- **Alerts:** lag over 30 s, DLQ rate, 5xx rate.
- **Errors:** Sentry.

---

## 12. Step-by-step plan

### Step 2: multi-tenant data model + migrations + ingestion
- **Migrations:** `migrations/001_initial_schema.sql` creates `accounts` (seeded with `default`), `runs`, `events`, `calls`, `agents` and `webhook_logs`, with every key, foreign key, partial index and check constraint. `shared/db/migrate.ts` is the runner, `npm run db:migrate` calls it, and `MIGRATE_ON_START` runs it at boot.
- **Models:** Sequelize models mirroring the tables.
- **Pure domain:** `verify-signature` and `parse-webhook-event` (envelope, then type fields, strict `occurred_at` with a round-trip check).
- **Services:** `AccountDirectory` (env plus table, cached), `PostgresEventStore.append` (one transaction: run, event `ON CONFLICT`, run clock and count, log row), `ProjectorSignal` (in-process; consumed in step 3), and `webhook-log-service` for rejections (best effort).
- **Middlewares:** `webhook-body` (raw body, 64 KB, `413` logged), `webhook-account` (`401 unknown_account`), `webhook-signature` (`401`).
- **Controller and routes:** `POST /webhooks/calls` and `POST /webhooks/:accountId/calls`.
- **Other:** `GET /health/live` (no database), and the error handler maps database outages and timeouts to `503`. Pool acquire and `statement_timeout` are both 2 s.
- **Tests:**
  - unit tests for signature and parsing (table-driven);
  - API tests against a real Postgres `callpulse_test` database, created and migrated by Jest `globalSetup`, covering every outcome, duplicates, conflicting bodies, a racing concurrent duplicate, unknown accounts, and the log rows.
- **Done when:** the simulator's `--pack all` shows **no unexpected responses** (stats may still fail until step 3).

### Step 3: projector + stats
- **Domain (pure):** `merge-call`, `merge-agent`, `compute-stats`.
- **`projection-service.applyEvent`:** lock order, exactly once. **`workers/projector.ts`:** claim, backoff, quarantine, wake-ups. Plus catch-up on read.
- **Endpoint:** `GET /api/stats`.
- **Tests:** the oracle tests, plus the SIMULATION.md scenarios S2–S9, S13, S14 and S16.
- **Done when:** `--pack all` passes locally on seeds 1, 2, 42 and 1337.

### Step 4: live feed
- **Endpoints:** `GET /api/runs`, `GET /api/runs/:runId/snapshot`, `GET /api/runs/:runId/stream`.
- **Services:** the live bus, and the run hub (coalescing, heartbeat, cleanup).
- **Retention:** the `retention` timer.

### Step 5: dashboard UI
- **Code:** `useLiveRun`, the components from section 9, and the jotai atoms.
- **Manual checks** with `--rate 3`:
  - Kill the API mid-run and restart it: the UI recovers.
  - Stop Postgres for 5 s: the vendor retries and the dashboard catches up.

### Step 6: deploy
- **Services:** Neon (database), Render web service (API + projector), Vercel (dashboard). Secrets live only in the hosts' dashboards.
- **Keep-alive:** a GitHub Actions cron pings `/health/live` (no database touch) every 10 minutes. Render free instances sleep after 15 minutes, and waking takes longer than the simulator's ~13 s retry window.
- **To verify at deploy:** Neon's current free compute limits and how long its compute takes to wake.
- **Done when:** the simulator's `--pack all` passes against production.

### Step 7: hardening, CI, observability
- **CI:** typecheck, lint and tests with a Postgres service; the frontend build; and the simulator run against the booted API.
- **Edge-case sweep** against SIMULATION.md.
- **Error handler:** maps database connection errors and timeouts to `503`.

### Step 8: docs and transcripts
- **README:** five commands or fewer, using a root `package.json` that runs both apps.
- **DESIGN.md:** 1–2 pages, condensed from sections 3, 5, 6, 7 and 11.
- **AI_NOTES.md:** the tools used and where I was overruled. For example: you questioned "no queue" and steered us to a queue-based design; the body excerpt was dropped after re-checking the contract; the starter's 422 became 400.
- **`transcripts/`**: full session exports.

### Step 9 (stretch): AI feature
"Explain this run": a supervisor brief from the Claude API, hidden when `ANTHROPIC_API_KEY` is absent. **It's the first thing cut** if time runs short.

---

## 13. Trade-offs to defend
1. **Postgres as the queue vs BullMQ vs no queue.**
   - **Gains:** accepting and enqueuing is atomic, there's no second store or dual-write gap, and projection still runs asynchronously with retries.
   - **Costs:** the Postgres queue is a low-volume design, and Kafka replaces it at scale (section 11).
2. **An event log plus projections vs computing everything from events.**
   - **Gains:** reads are cheap, and replay and audit remain possible.
   - **Costs:** every event is written twice, and the projections lag by milliseconds (which catch-up on read covers for stats).
3. **Full SSE snapshots vs deltas or WebSockets.** Recovery is trivially correct, at the cost of slightly larger payloads: a few KB, at most 4 per second.
4. **Commutative merges vs a reorder buffer.**
   - **Gains:** no waiting, and no watermarks to tune.
   - **Costs:** every column needs an order-independent rule, enforced by the shuffled oracle tests.
5. **Requiring `data.from` / `data.queue`, and requiring a timezone on `occurred_at`.** This is the literal, unambiguous reading of the contract. It risks rejecting events from a looser vendor.
6. **A logs table without bodies.** It follows "not stored" exactly, at the cost of less forensic detail. The hash plus the ids is the compromise.

## 14. Cut list (in order)
AI feature → delivery and pipeline strip → polling fallback → SLA threshold UI (fixed at 80 %) → CI simulator job.

**Never cut:** contract correctness, catch-up on read, tests for the stats rules, deployment, README accuracy.

## 15. Time tracking
The brief's time-box is 2 hours. Planning and scaffolding time is logged per step here, and the honest total goes into the README.

| Step | Time |
|---|---|
| 0–1 | ~… |
