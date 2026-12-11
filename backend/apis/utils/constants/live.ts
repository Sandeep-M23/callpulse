// Changes within this window are sent as one snapshot
export const SNAPSHOT_COALESCE_MS = 250;

// Comment line sent this often so proxies keep idle streams open
export const SSE_HEARTBEAT_MS = 15_000;

// Reconnect delay suggested to EventSource clients
export const SSE_RETRY_MS = 2_000;

// Response headers for a server-sent events stream; X-Accel-Buffering stops proxies buffering it
export const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

// Run changes within this window are sent as one run list
export const RUN_LIST_COALESCE_MS = 500;
