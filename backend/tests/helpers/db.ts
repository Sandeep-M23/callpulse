import { QueryTypes } from 'sequelize';
import { sequelize } from '../../shared/config/db';
import { accountDirectory } from '../../shared/services/account-directory';
import { DEFAULT_ACCOUNT_ID } from '../../shared/utils/constants/webhook';

/** Empties every table except the seeded default account. */
export const resetDb = async () => {
  await sequelize.query(
    'TRUNCATE webhook_logs, agents, calls, events, runs RESTART IDENTITY CASCADE'
  );
  await sequelize.query('DELETE FROM accounts WHERE account_id <> :id', {
    replacements: { id: DEFAULT_ACCOUNT_ID },
  });
  accountDirectory.clearCache();
};

export const createAccount = (
  accountId: string,
  webhookSecret: string | null
) =>
  sequelize.query(
    'INSERT INTO accounts (account_id, name, webhook_secret) VALUES (:accountId, :accountId, :webhookSecret)',
    { replacements: { accountId, webhookSecret } }
  );

export const rows = <T extends object>(
  sql: string,
  replacements: Record<string, unknown> = {}
) => sequelize.query<T>(sql, { replacements, type: QueryTypes.SELECT });

export const count = async (table: string) => {
  const [row] = await rows<{ n: string }>(`SELECT count(*) AS n FROM ${table}`);
  return Number(row.n);
};
