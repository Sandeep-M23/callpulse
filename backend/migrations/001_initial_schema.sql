-- 001: multi-tenant call event store, projections and delivery log.
-- Every key starts with account_id. Times are epoch milliseconds (bigint)
-- so wait arithmetic and the 20 s SLA boundary are exact integers.

CREATE TABLE accounts (
  account_id     text PRIMARY KEY CHECK (account_id ~ '^[a-z0-9][a-z0-9_-]{0,62}$'),
  name           text NOT NULL,
  -- Null means "use the WEBHOOK_SECRET env var" (the default account).
  webhook_secret text NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

INSERT INTO accounts (account_id, name) VALUES ('default', 'Default account');

CREATE TABLE runs (
  account_id    text NOT NULL REFERENCES accounts (account_id),
  run_id        text NOT NULL,
  -- Latest occurred_at seen: the run's "current time". Never moves backwards.
  clock_ms      bigint NOT NULL,
  event_count   integer NOT NULL DEFAULT 0,
  -- Projected events applied; the dashboard snapshot version.
  version       integer NOT NULL DEFAULT 0,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_event_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, run_id)
);

CREATE INDEX runs_account_recent_idx ON runs (account_id, last_event_at DESC);

-- The durable inbox and the queue: processed_at IS NULL means pending.
CREATE TABLE events (
  id               bigserial PRIMARY KEY,
  account_id       text NOT NULL,
  run_id           text NOT NULL,
  event_id         text NOT NULL,
  type             text NOT NULL,
  occurred_at_ms   bigint NOT NULL,
  call_id          text NULL,
  agent_id         text NULL,
  payload          jsonb NOT NULL,
  payload_hash     char(64) NOT NULL,
  received_at      timestamptz NOT NULL DEFAULT now(),
  processed_at     timestamptz NULL,
  process_attempts smallint NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz NULL,
  last_error       text NULL,
  FOREIGN KEY (account_id, run_id) REFERENCES runs (account_id, run_id),
  CONSTRAINT events_dedupe_key UNIQUE (account_id, run_id, event_id)
);

CREATE INDEX events_pending_idx ON events (id) WHERE processed_at IS NULL;
CREATE INDEX events_run_pending_idx ON events (account_id, run_id, id) WHERE processed_at IS NULL;

CREATE TABLE calls (
  account_id        text NOT NULL,
  run_id            text NOT NULL,
  call_id           text NOT NULL,
  queued_at_ms      bigint NULL,
  queued_event_id   text NULL,
  from_number       text NULL,
  queue             text NULL,
  ringing_at_ms     bigint NULL,
  ringing_agent_id  text NULL,
  answered_at_ms    bigint NULL,
  answered_event_id text NULL,
  agent_id          text NULL,
  ended_at_ms       bigint NULL,
  ended_event_id    text NULL,
  end_reason        text NULL CHECK (end_reason IN ('completed', 'abandoned')),
  last_event_ms     bigint NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, run_id, call_id),
  FOREIGN KEY (account_id, run_id) REFERENCES runs (account_id, run_id)
);

CREATE INDEX calls_recent_idx ON calls (account_id, run_id, last_event_ms DESC);

CREATE TABLE agents (
  account_id      text NOT NULL,
  run_id          text NOT NULL,
  agent_id        text NOT NULL,
  name            text NULL,
  -- Null means the agent never sent a status event: excluded from stats.
  status          text NULL CHECK (status IN ('available', 'on_call', 'break', 'offline')),
  status_at_ms    bigint NULL,
  status_event_id text NULL,
  first_seen_ms   bigint NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, run_id, agent_id),
  FOREIGN KEY (account_id, run_id) REFERENCES runs (account_id, run_id)
);

-- Every delivery attempt, whatever the outcome. Never stores the body.
CREATE TABLE webhook_logs (
  id               bigserial PRIMARY KEY,
  request_id       text NOT NULL,
  received_at      timestamptz NOT NULL DEFAULT now(),
  -- No FK: an unknown account must still be loggable.
  account_id       text NULL,
  outcome          text NOT NULL CHECK (outcome IN (
                     'accepted', 'duplicate', 'ignored_unknown_type',
                     'rejected_signature', 'rejected_invalid', 'error')),
  http_status      smallint NOT NULL,
  reason           text NULL,
  run_id           text NULL,
  event_id         text NULL,
  event_type       text NULL,
  event_pk         bigint NULL REFERENCES events (id) ON DELETE SET NULL,
  payload_conflict boolean NOT NULL DEFAULT false,
  body_sha256      char(64) NULL,
  body_bytes       integer NOT NULL DEFAULT 0,
  source_ip        text NULL,
  user_agent       text NULL,
  duration_ms      integer NULL
);

CREATE INDEX webhook_logs_run_idx ON webhook_logs (account_id, run_id, received_at DESC);
CREATE INDEX webhook_logs_received_idx ON webhook_logs (received_at);
