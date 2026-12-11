// Resolves a tenant's webhook signing secret (env for the default account, accounts table for the rest)
export interface AccountDirectory {
  getWebhookSecret(accountId: string): Promise<string | null>;
}

// A cached secret lookup, including misses
export interface CacheEntry {
  secret: string | null;
  expiresAt: number;
}
