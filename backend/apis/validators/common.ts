import { query } from 'express-validator';
import { ACCOUNT_ID_PATTERN } from '../../shared/utils/constants/account';

// Optional ?account_id= shared by every read endpoint
export const accountQuery = query('account_id')
  .optional()
  .isString()
  .matches(ACCOUNT_ID_PATTERN)
  .withMessage('account_id is invalid');
