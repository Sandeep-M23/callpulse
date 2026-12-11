import { QueryTypes } from 'sequelize';
import { env } from '../config/env';
import { sequelize } from '../config/db';
import { AccountDirectory, CacheEntry } from '../interfaces/accountDirectory';
import {
  DEFAULT_ACCOUNT_ID,
  SECRET_FOUND_TTL_MS,
  SECRET_MISSING_TTL_MS,
} from '../utils/constants/account';

// Account directory backed by the accounts table, with a short in-memory cache
export const createPostgresAccountDirectory = (): AccountDirectory & {
  clearCache(): void;
} => {
  const cache = new Map<string, CacheEntry>();

  return {
    async getWebhookSecret(accountId) {
      // The default account's secret lives only in the environment
      if (accountId === DEFAULT_ACCOUNT_ID) return env.webhookSecret;

      const cached = cache.get(accountId);
      if (cached && cached.expiresAt > Date.now()) return cached.secret;

      // Look it up and cache the answer, misses for less time than hits
      const [row] = await sequelize.query<{ webhook_secret: string | null }>(
        'SELECT webhook_secret FROM accounts WHERE account_id = :accountId',
        { replacements: { accountId }, type: QueryTypes.SELECT }
      );
      const secret = row?.webhook_secret ?? null;
      cache.set(accountId, {
        secret,
        expiresAt:
          Date.now() + (secret ? SECRET_FOUND_TTL_MS : SECRET_MISSING_TTL_MS),
      });
      return secret;
    },
    clearCache() {
      cache.clear();
    },
  };
};

// Shared instance used by the webhook middlewares
export const accountDirectory = createPostgresAccountDirectory();
