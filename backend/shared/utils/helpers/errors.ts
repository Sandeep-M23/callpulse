// Message for logging: the Error's message, or the thrown value as-is
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : error;
