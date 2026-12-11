import { Request, Response } from 'express';
import { HttpError } from 'http-errors';
import { env } from '../../../shared/config/env';
import { logger } from '../../../shared/config/logger';
import { askAssistant } from '../../services/assistant/assistantService';
import { createGeminiClient } from '../../services/assistant/geminiClient';
import { asyncHandler, httpResponse } from '../../utils/helpers/httpResponse';
import { accountOf } from '../../utils/helpers/request';

// POST /api/runs/:runId/assistant: answers a question about the run, or summarises it
export const askRunAssistant = asyncHandler(
  async (req: Request, res: Response) => {
    // Without a key the feature is off; say so plainly instead of a generic 5xx
    if (!env.geminiApiKey) {
      return res.status(503).json(
        httpResponse({
          status: 503,
          message:
            'The run assistant is not configured (GEMINI_API_KEY is empty)',
          data: { reason: 'ai_disabled' },
        })
      );
    }

    try {
      const answer = await askAssistant(
        { accountId: accountOf(req), runId: req.params.runId },
        req.body?.question,
        createGeminiClient({ apiKey: env.geminiApiKey, model: env.geminiModel })
      );
      return res.status(200).json(httpResponse({ data: answer }));
    } catch (error) {
      // Provider failures keep their reason so the dashboard can explain them; anything else is a normal error
      if (error instanceof HttpError && error.reason) {
        logger.warn('Run assistant failed', {
          requestId: req.requestId,
          status: error.status,
          reason: error.reason,
          detail: error.detail,
        });
        return res.status(error.status).json(
          httpResponse({
            status: error.status,
            message: error.message,
            data: { reason: error.reason },
          })
        );
      }
      throw error;
    }
  },
  'askRunAssistant'
);
