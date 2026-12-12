# AI notes

## Tools used

- **Claude Code** (CLI) was the only AI tool I used. It helped with planning, backend and frontend code, tests, CI, Docker and deployment setup, debugging and docs, and it used a Figma connection for the first dashboard redesign. All sessions, including deployment and documentation, are in [transcripts/](transcripts/). Besides secrets, I also redacted references to my earlier private projects there; [transcripts/README.md](transcripts/README.md) says exactly what.
- **Google Gemini** (`gemini-3.5-flash-lite`, free tier) powers the dashboard's run assistant. It is part of the product, not a development tool.
- No other AI tools were used for any part of this.

## Where the AI was wrong or I overrode it

1. **Rejected webhooks left no trace.** The first plan dropped rejected webhooks and leaned towards fewer tables. I asked how we would prove what was rejected and kept the separate tables. That led to a `webhook_logs` table for every delivery, verifying and saving before the `2xx`, and Postgres as the queue ([docs/PLAN.md](docs/PLAN.md), sections 3 and 7).
2. **Code organisation.** Claude put types inline with a comment on every field. I rejected that: types live in dedicated folders without field comments, and constants and helpers live in `utils/`.

A smaller one: the AI assistant listed only 8 of the 11 calls that had duplicate webhooks. Its log lookup returned just the newest 50 rows and never said the list was cut off. Comparing its answer with the database exposed this, and I fixed the lookup (it now returns totals and a per-call breakdown) instead of rewording the prompt.

## What I did myself

- **Frontend structure:** I reorganised the dashboard into `dashboard.tsx` plus `widgets/*` folders by area, grouped the shared components, moved types, constants and helpers into their own folders, renamed files to camelCase, and edited components by hand (card headers, the info tooltip, the live-run hook).
- **Backend flow design:** the decisions behind the webhook flow were mine: what is stored and when, the table layout, Postgres as the queue, and keeping it easy to extend. I applied the same naming and folder structure to the backend.
- **Backend code:** Claude wrote the implementation, including the projector, to those decisions. I reviewed it by running the simulator and stepping through the flow with breakpoints.
