import { QueryTypes } from 'sequelize';
import { env } from '../config/env';
import { sequelize } from '../config/db';
import { AccountDirectory } from '../interfaces/account-directory';
import { DEFAULT_ACCOUNT_ID } from '../utils/constants/webhook';

const FOUND_TTL_MS = 60_000;
// Short, so a newly created account starts working quickly.
const MISSING_TTL_MS = 5_000;

interface CacheEntry {
  secret: string | null;
  expiresAt: number;
}

export const createPostgresAccountDirectory = (): AccountDirectory & {
  clearCache(): void;
} => {
  const cache = new Map<string, CacheEntry>();

  return {
    async getWebhookSecret(accountId) {
      // The default account's secret lives only in the environment.
      if (accountId === DEFAULT_ACCOUNT_ID) return env.webhookSecret;

      const cached = cache.get(accountId);
      if (cached && cached.expiresAt > Date.now()) return cached.secret;

      const [row] = await sequelize.query<{ webhook_secret: string | null }>(
        'SELECT webhook_secret FROM accounts WHERE account_id = :accountId',
        { replacements: { accountId }, type: QueryTypes.SELECT }
      );
      const secret = row?.webhook_secret ?? null;
      cache.set(accountId, {
        secret,
        expiresAt: Date.now() + (secret ? FOUND_TTL_MS : MISSING_TTL_MS),
      });
      return secret;
    },
    clearCache() {
      cache.clear();
    },
  };
};

export const accountDirectory = createPostgresAccountDirectory();
