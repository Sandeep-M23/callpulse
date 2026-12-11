import express, { Router } from 'express';
import * as assistantController from '../../controllers/assistant/assistant';
import { validateAskAssistant } from '../../validators/assistant';

// Run assistant, mounted under /api
const router = Router();

// Ask a question about a run, or get a summary with an empty body
router.post(
  '/runs/:runId/assistant',
  express.json({ limit: '4kb' }),
  validateAskAssistant,
  assistantController.askRunAssistant
);

export default router;
