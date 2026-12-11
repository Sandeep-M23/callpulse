import { query } from 'express-validator';
import { MAX_ID_LENGTH } from '../../shared/utils/constants/webhook';
import { accountQuery } from './common';
import { validateResult } from './resultValidator';

// GET /api/stats: run_id is required
export const validateStatsQuery = [
  query('run_id')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('run_id is required')
    .isLength({ max: MAX_ID_LENGTH })
    .withMessage('run_id is too long'),
  accountQuery,
  validateResult,
];
