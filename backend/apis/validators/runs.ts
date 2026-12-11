import { param } from 'express-validator';
import { MAX_ID_LENGTH } from '../../shared/utils/constants/webhook';
import { accountQuery } from './common';
import { validateResult } from './resultValidator';

// GET /api/runs
export const validateListRuns = [accountQuery, validateResult];

// Routes under /api/runs/:runId
export const validateRunParams = [
  param('runId')
    .isString()
    .isLength({ min: 1, max: MAX_ID_LENGTH })
    .withMessage('runId is invalid'),
  accountQuery,
  validateResult,
];
