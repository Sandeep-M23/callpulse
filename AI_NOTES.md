# AI notes

## Tools used

- **Claude Code** (CLI, in a terminal) was the only AI tool used. It did most of the typing: scaffolding from my existing starter projects, the backend and frontend implementation, tests, CI, Docker and deployment configuration, debugging, and drafting the docs. It also used a Figma connection (MCP) for the first dashboard redesign. The [transcripts/](transcripts/) folder contains the development phase (planning, implementation, tests, CI and docs); the later deployment setup is not included. Early in the first session I pointed it at my earlier private projects (my previous work) so it could learn the stack and conventions I prefer, and I used them as references, including as the starting point for the scaffold. Their code is not published: those parts of the transcripts are redacted, as described in [transcripts/README.md](transcripts/README.md).
- **Google Gemini** (`gemini-3.5-flash-lite`, free tier) is part of the product, not a development tool: it powers the dashboard's run assistant.
- No other AI tools (no ChatGPT, Copilot or IDE assistants) were used for any part of this.

## Where the AI was wrong or I overrode it

1. **The first plan had no trace of rejected webhooks, and wanted fewer tables.** I asked why webhooks that get rejected leave no proof, kept the separate tables instead of one events table, and asked why we could not verify the signature outside the queue and still process inside it, as I had done in an earlier webhook project. That led to a `webhook_logs` table that records every delivery whatever its outcome, signature and validation checks before the `2xx`, and Postgres as the queue ([docs/PLAN.md](docs/PLAN.md), sections 3 and 7).
2. **Code organisation.** Claude put types inline and commented each interface field. I rejected that: types and interfaces live in dedicated folders with no comments inside them, and constants and helpers live in `utils/{constants,helpers}`, matching how my other projects are organised.

A smaller one: Claude's first version of the run assistant answered "which calls had duplicate webhooks?" with 8 of the 11 calls, because its logs lookup silently returned only the newest 50 rows. Checking the answer against the database showed it, and the fix was in the tool (totals, a truncated flag, a complete per-call breakdown), not the prompt.

## What I did myself

- **Frontend structure.** I reorganised the dashboard into `dashboard.tsx` plus `widgets/*` folders by area (metrics, queue, agents, recent calls, chart, top bar), grouped the shared components, moved types, constants and helpers into their own folders, and renamed files to camelCase. I also made hands-on edits to components (the card headers, removing hover from the info tooltip, the live-run hook).
- **Backend flow design.** The decisions behind the webhook flow were mine: what is stored and when (verify and persist before answering, log every delivery), the table layout, Postgres as the queue, and keeping the design easy to extend later. I applied the same camelCase and folder structure to the backend and added `shared/models`.
- **Implementation of the backend** (including the projector) was written by Claude to those decisions, and I reviewed it by running the simulator and walking through the flow with breakpoints.
