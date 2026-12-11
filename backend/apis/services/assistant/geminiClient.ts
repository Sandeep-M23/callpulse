import createError from 'http-errors';
import {
  GenerateSteps,
  InteractionResponse,
  InteractionStep,
} from '../../interfaces/services/assistant';
import {
  ASSISTANT_SYSTEM_PROMPT,
  ASSISTANT_TOOL_DECLARATIONS,
  GEMINI_INTERACTIONS_URL,
  GEMINI_RETRY_DELAY_MS,
  GEMINI_RETRY_STATUSES,
  GEMINI_TIMEOUT_MS,
} from '../../utils/constants/assistant';

// Calls Gemini's Interactions API statelessly (store: false, full history each turn) with the assistant's prompt and tools; failures become HTTP errors with a reason
export const createGeminiClient = ({
  apiKey,
  model,
}: {
  apiKey: string;
  model: string;
}): GenerateSteps => {
  return async (history: InteractionStep[]) => {
    // One request with the whole conversation so far; nothing is stored on Google's side
    const send = () =>
      fetch(GEMINI_INTERACTIONS_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model,
          input: history,
          system_instruction: ASSISTANT_SYSTEM_PROMPT,
          tools: ASSISTANT_TOOL_DECLARATIONS,
          generation_config: { temperature: 0.2 },
          store: false,
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });

    // A temporary overload on Google's side gets one retry after a short pause
    let res: Response;
    try {
      res = await send();
      if (GEMINI_RETRY_STATUSES.includes(res.status)) {
        await new Promise(resolve =>
          setTimeout(resolve, GEMINI_RETRY_DELAY_MS)
        );
        res = await send();
      }
    } catch (error) {
      throw createError(502, 'The AI provider did not respond', {
        reason: 'ai_unavailable',
        cause: error,
      });
    }

    // Free-tier quota is per minute and per day, so surface it as its own case
    if (res.status === 429) {
      throw createError(429, 'The AI provider rate limit was reached', {
        reason: 'ai_rate_limited',
      });
    }
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      throw createError(502, `The AI provider returned ${res.status}`, {
        reason: 'ai_unavailable',
        detail,
      });
    }

    // The model's new steps; none at all is treated as a provider failure
    const body = (await res.json()) as InteractionResponse;
    if (!body.steps?.length) {
      throw createError(502, 'The AI provider returned an empty answer', {
        reason: 'ai_unavailable',
        detail: body.status,
      });
    }
    return body.steps;
  };
};
