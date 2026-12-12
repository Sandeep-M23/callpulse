# CallPulse

A live call-centre dashboard. A telephony vendor posts signed webhook events about calls and agents; CallPulse stores them, turns them into per-run call and agent state, serves the stats contract, and pushes every change to a browser dashboard in real time.

- **Backend:** Node 22, Express, PostgreSQL 16 (Sequelize, raw SQL), server-sent events
- **Frontend:** Next.js 16, React 19, TanStack Query, Tailwind, shadcn/ui
- **Design notes:** [DESIGN.md](DESIGN.md) · **AI usage:** [AI_NOTES.md](AI_NOTES.md) · **AI sessions:** [transcripts/](transcripts/)

## Prerequisites

| Tool                | Version                               | Used for                                           |
| ------------------- | ------------------------------------- | -------------------------------------------------- |
| Docker with Compose | Docker Desktop 4.30+ / Compose v2.20+ | running Postgres, the API and the dashboard        |
| Node.js             | 22.x                                  | running the simulator (and tests, if you run them) |

No accounts are needed. Everything, including the database, runs locally.

## Run it

From clone to a running stack, then a full simulator run:

```bash
git clone https://github.com/Sandeep-M23/callpulse.git
cd callpulse
docker compose up --build --wait
node simulator/sim.mjs --url http://localhost:5000/webhooks/calls --secret change-me-local-secret --pack all
```

The first build takes about two minutes. `--wait` returns once Postgres, the API and the dashboard all report healthy. Database migrations run automatically when the API starts.

Open http://localhost:3000 and watch the run arrive. To watch it build up slowly, add `--rate 3` to the simulator command.

Stop everything with `docker compose down` (add `-v` to also delete the database).

### Local URLs

| What                         | URL                                                         |
| ---------------------------- | ----------------------------------------------------------- |
| Dashboard                    | http://localhost:3000                                       |
| Webhook endpoint             | `POST` http://localhost:5000/webhooks/calls                 |
| Stats endpoint               | `GET` http://localhost:5000/api/stats?run_id=&lt;run_id&gt; |
| Health (checks the database) | http://localhost:5000/health                                |

If a port is already taken, move it, for example `BACKEND_PORT=5100 FRONTEND_PORT=3100 POSTGRES_PORT=54400 docker compose up --build --wait`. The dashboard is rebuilt to point at the new API port.

## Live deployment

| What             | URL                                                                      |
| ---------------- | ------------------------------------------------------------------------ |
| Dashboard        | https://callpulse-orpin.vercel.app                                       |
| Webhook endpoint | `POST` https://callpulse-api.onrender.com/webhooks/calls                 |
| Stats endpoint   | `GET` https://callpulse-api.onrender.com/api/stats?run_id=&lt;run_id&gt; |

The shared secret is sent in the submission email, not stored here. Run the simulator against it:

```bash
node simulator/sim.mjs --url https://callpulse-api.onrender.com/webhooks/calls --secret <secret from the email> --pack all
```

Hosting is all free tier: the dashboard on Vercel, the API as a Docker service on Render (Virginia, [render.yaml](render.yaml)) and Postgres on Neon (same AWS region, so a query is a millisecond or two). Render's free tier sleeps after 15 minutes without traffic and takes 30 to 60 seconds to wake, which is longer than the simulator keeps retrying. An external monitor on [cron-job.org](https://cron-job.org) requests `/health/live` every 5 minutes, around the clock, to prevent that. A scheduled GitHub Actions job ([keep-alive.yml](.github/workflows/keep-alive.yml)) does the same as a backup, offset from the top of the hour as GitHub's docs advise, since GitHub can delay or drop scheduled runs under load. If a first request still arrives while it is waking, wait a minute and run the simulator again.

## Environment variables

Docker Compose sets everything the stack needs. Each app also has a `.env.example` listing every variable with a safe sample value: [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example).

**The webhook secret is `WEBHOOK_SECRET`.** It is the HMAC-SHA256 key for the `X-Signature` header and must match the simulator's `--secret`. Compose defaults it to `change-me-local-secret`; override it with `WEBHOOK_SECRET=... docker compose up --build --wait`.

| Variable                                        | App      | Default                  | Purpose                                                                                                               |
| ----------------------------------------------- | -------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `WEBHOOK_SECRET`                                | backend  | `change-me-local-secret` | shared secret for webhook signatures                                                                                  |
| `DATABASE_URL`                                  | backend  | Compose's Postgres       | Postgres connection string                                                                                            |
| `DB_SSL`                                        | backend  | `false`                  | `true` for hosted Postgres                                                                                            |
| `DB_TIMEOUT_MS`                                 | backend  | `2000`                   | pool and statement timeout, kept under the vendor's 3 s                                                               |
| `MIGRATE_ON_START`                              | backend  | `true`                   | apply `backend/migrations` at boot                                                                                    |
| `PROJECTOR_ENABLED`                             | backend  | `true`                   | run the event projector inside the API process                                                                        |
| `PROJECTOR_POLL_MS` / `PROJECTOR_IDLE_AFTER_MS` | backend  | `5000` / `600000`        | safety poll while traffic is recent                                                                                   |
| `CORS_ORIGINS`                                  | backend  | empty (any origin)       | dashboard origin(s) allowed in production; `*` matches one hostname label, e.g. `https://callpulse-*-team.vercel.app` |
| `GEMINI_API_KEY`                                | backend  | empty (assistant off)    | optional: enables the AI run assistant                                                                                |
| `GEMINI_MODEL`                                  | backend  | `gemini-3.5-flash-lite`  | Gemini model for the assistant                                                                                        |
| `NEXT_PUBLIC_API_BASE_URL`                      | frontend | `http://localhost:5000`  | where the dashboard calls the API (build time)                                                                        |
| `NEXT_PUBLIC_ACCOUNT_ID`                        | frontend | `default`                | which account's runs the dashboard shows                                                                              |

### Optional: the AI run assistant

The dashboard's **Ask AI** button summarises a run and answers questions about it ("which calls were abandoned?", "were there duplicate webhooks?") using Google Gemini's free tier. It is off unless a key is set:

```bash
GEMINI_API_KEY=your-key docker compose up --build --wait
```

A free key comes from https://aistudio.google.com (no card needed). Without a key everything else works and the panel explains how to switch it on.

## Tests

The backend has 168 tests: unit tests for signature checks, parsing and the projection rules (including every simulator check across 50 seeds, delivered in order and shuffled, through the real parser and merge rules), and API tests against a real Postgres for the webhook, stats, live streams, projector recovery and the assistant. They need Postgres running:

```bash
docker compose up -d --wait postgres
cd backend && npm ci && npm test
```

Tests use their own `callpulse_test` database and never touch the development one. Other checks:

```bash
cd backend && npm run typecheck && npm run lint
cd frontend && npm ci && npm run typecheck && npm run lint && npm run build
```

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs all of the above on every push, then starts the built API and runs the full simulator pack against it.

## Developing without Docker for the apps

Run only the database in Docker and the apps with hot reload:

```bash
docker compose up -d --wait postgres
(cd backend && cp .env.example .env && npm ci && npm run dev)            # API on :5000, in one terminal
(cd frontend && cp .env.example .env.local && npm ci && npm run dev)      # dashboard on :3000, in another
```

## Project layout

```
backend/
  apis/         Express app: routes, middlewares (raw body, account, signature), controllers, services, SSE hubs
  shared/       domain rules (parse, verify, merge, stats), event store, projection, config, interfaces
  workers/      the projector loop that turns stored events into call and agent state
  migrations/   numbered SQL migrations
  tests/        unit and API tests
frontend/
  app/                       Next.js app router entry
  components/block/dashboard dashboard widgets (metrics, queue, agents, recent calls, chart, assistant)
  hooks/                     live run list and run snapshot over SSE, with polling fallback
simulator/      the vendor simulator from the brief
docs/           planning notes
```

## Time spent

About 4 to 5 hours in total, spread over 10 to 12 December 2026, and not all of it deep, focused work: a good part was reviewing, restructuring and trying things out with an AI assistant.
