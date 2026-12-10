/**
 * Resolves the webhook signing secret for a tenant. Today: env var for the
 * default account, the accounts table for the rest. Later: a secrets manager,
 * or two active secrets during rotation.
 */
export interface AccountDirectory {
  /** The secret, or null when the account does not exist or has none. */
  getWebhookSecret(accountId: string): Promise<string | null>;
}
