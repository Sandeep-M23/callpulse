import { QueryTypes } from 'sequelize';
import { sequelize } from '../../shared/config/db';
import { accountDirectory } from '../../shared/services/accountDirectory';
import { DEFAULT_ACCOUNT_ID } from '../../shared/utils/constants/account';

// Empties every table except the seeded default account
export const resetDb = async () => {
  await sequelize.query(
    'TRUNCATE webhook_logs, agents, calls, events, runs RESTART IDENTITY CASCADE'
  );
  await sequelize.query('DELETE FROM accounts WHERE account_id <> :id', {
    replacements: { id: DEFAULT_ACCOUNT_ID },
  });
  accountDirectory.clearCache();
};

// Adds a tenant with the given webhook secret
export const createAccount = (
  accountId: string,
  webhookSecret: string | null
) =>
  sequelize.query(
    'INSERT INTO accounts (account_id, name, webhook_secret) VALUES (:accountId, :accountId, :webhookSecret)',
    { replacements: { accountId, webhookSecret } }
  );

// Runs a SELECT and returns its rows
export const rows = <T extends object>(
  sql: string,
  replacements: Record<string, unknown> = {}
) => sequelize.query<T>(sql, { replacements, type: QueryTypes.SELECT });

// Row count of a table
export const count = async (table: string) => {
  const [row] = await rows<{ n: string }>(`SELECT count(*) AS n FROM ${table}`);
  return Number(row.n);
};
