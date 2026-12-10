import { param, query } from 'express-validator';
import {
  ACCOUNT_ID_PATTERN,
  MAX_ID_LENGTH,
} from '../../shared/utils/constants/webhook';
import { validateResult } from './result-validator';

const accountQuery = query('account_id')
  .optional()
  .isString()
  .matches(ACCOUNT_ID_PATTERN)
  .withMessage('account_id is invalid');

export const validateListRuns = [accountQuery, validateResult];

export const validateRunParams = [
  param('runId')
    .isString()
    .isLength({ min: 1, max: MAX_ID_LENGTH })
    .withMessage('runId is invalid'),
  accountQuery,
  validateResult,
];
