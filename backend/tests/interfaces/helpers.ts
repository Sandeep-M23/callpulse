// Options for postWebhook
export interface PostOptions {
  secret?: string;
  path?: string;
  signature?: string | null;
  contentType?: string | null;
}

// One check and seed from the simulator, with its bodies and expected stats
export interface SimFixture {
  check: string;
  seed: number;
  runId: string;
  bodies: string[];
  expected: Record<string, number>;
}
