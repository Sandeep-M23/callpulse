import express from 'express';
import { WEBHOOK_BODY_LIMIT } from '../../../shared/utils/constants/webhook';

// Reads any content type as a Buffer so the signature is checked against the exact bytes sent
export const rawParser = express.raw({
  type: () => true,
  limit: WEBHOOK_BODY_LIMIT,
});
