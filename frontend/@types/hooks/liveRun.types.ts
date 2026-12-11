export type ConnectionState =
  'idle' | 'connecting' | 'live' | 'reconnecting' | 'polling';

export interface StreamStatus {
  runId: string | null;
  state: ConnectionState;
  lastMessageAt: number | null;
}
