import { AssistantErrorReason } from '@/@types/api/assistant.types';

// The assistant can take several model turns, so allow longer than normal requests.
export const ASSISTANT_TIMEOUT_MS = 60_000;

// Longest question the backend accepts.
export const ASSISTANT_QUESTION_MAX = 500;

// Label shown for the one-click summary.
export const SUMMARY_LABEL = 'Summarise this run';

// Starter questions shown before the first message.
export const ASSISTANT_SUGGESTIONS = [
  'Which calls were abandoned, and how long had they waited?',
  'Were there any duplicate or rejected webhooks?',
  'Which agent answered the most calls?',
  'Why is the service level below target?',
];

// How each lookup is named under an answer.
export const TOOL_LABELS: Record<string, string> = {
  get_run_overview: 'Run stats',
  list_calls: 'Calls',
  list_agents: 'Agents',
  get_webhook_logs: 'Webhook logs',
};

// What to tell the user for each failure the backend reports.
export const ASSISTANT_ERRORS: Record<AssistantErrorReason, string> = {
  ai_disabled:
    'The assistant is switched off. Add a free GEMINI_API_KEY to backend/.env and restart the backend.',
  ai_rate_limited:
    'The free AI quota is used up for the moment. Wait a minute and try again.',
  ai_unavailable: 'The AI provider did not answer. Try again in a moment.',
};
