import { Request } from 'express';
import { DEFAULT_ACCOUNT_ID } from '../../../shared/utils/constants/account';

// Tenant for read endpoints: ?account_id=, or the default account
export const accountOf = (req: Request) =>
  (req.query.account_id as string) || DEFAULT_ACCOUNT_ID;
