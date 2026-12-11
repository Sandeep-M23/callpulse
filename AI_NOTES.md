# AI notes

## Tools used

- **Claude Code** (CLI, in Cursor's terminal): planning (`docs/PLAN.md`, `docs/SIMULATION.md`), backend and frontend implementation, tests, CI, Docker setup, debugging, and drafting the docs. Every session is exported in [transcripts/](transcripts/).
- **Google Gemini** (`gemini-3.5-flash-lite`, free tier) is *inside* the product: it powers the dashboard's run assistant. It was not used to write code.

TODO(Sandeep): list any other AI tools you used (Cursor chat or autocomplete, ChatGPT, …). Their sessions also need exporting into `transcripts/`.

## Where the AI was wrong or I overrode it

TODO(Sandeep): replace these with your own words; they are drafts from the session history.

1. **Code organisation.** Claude put types inline and commented each interface field. I rejected that: types and interfaces now live in dedicated folders (`@types/…` in the frontend, `shared/interfaces` and `apis/interfaces` in the backend) with no comments inside them, and constants and helpers go in `utils/{constants,helpers}`, matching how my other projects are organised.
2. **The assistant's answers were incomplete, and I checked.** Asked which calls had duplicate webhooks, the first version named 8 of 11 calls. Comparing against the database showed the logs tool returned only the newest 50 of 80 rows with no sign it was cut off. The fix was in the tool (counts, a truncated flag, and a complete per-call breakdown), not the prompt.

## Code I wrote or rewrote myself

TODO(Sandeep): describe the part you wrote yourself. From the history, candidates are your restructure of the frontend into `components/block/dashboard/widgets/*` with camelCase files, the camelCase renames and `shared/models` in the backend, and your edits to `useLiveRun` and the panel headers.
