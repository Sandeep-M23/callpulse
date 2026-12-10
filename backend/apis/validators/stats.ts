import { query } from 'express-validator';
import {
  ACCOUNT_ID_PATTERN,
  MAX_ID_LENGTH,
} from '../../shared/utils/constants/webhook';
import { validateResult } from './result-validator';

export const validateStatsQuery = [
  query('run_id')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('run_id is required')
    .isLength({ max: MAX_ID_LENGTH })
    .withMessage('run_id is too long'),
  query('account_id')
    .optional()
    .isString()
    .matches(ACCOUNT_ID_PATTERN)
    .withMessage('account_id is invalid'),

  validateResult,
];
