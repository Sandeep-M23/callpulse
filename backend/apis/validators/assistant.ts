import { body } from 'express-validator';
import { QUESTION_MAX_LENGTH } from '../utils/constants/assistant';
import { validateRunParams } from './runs';

// POST /api/runs/:runId/assistant: optional question, a summary when empty
export const validateAskAssistant = [
  body('question')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: QUESTION_MAX_LENGTH })
    .withMessage(`question must be at most ${QUESTION_MAX_LENGTH} characters`),
  ...validateRunParams,
];
