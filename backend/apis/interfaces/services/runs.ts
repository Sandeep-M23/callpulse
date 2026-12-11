// A runs row as listed for the run picker
export interface RunListRow {
  run_id: string;
  event_count: number;
  version: number;
  clock_ms: string;
  first_seen_at: Date;
  last_event_at: Date;
}

// The runs columns a snapshot needs
export interface RunRow {
  version: number;
  event_count: number;
  clock_ms: string;
}

// webhook_logs count for one outcome
export interface OutcomeCountRow {
  outcome: string;
  n: string;
}

// A single count(*) result
export interface CountRow {
  n: string;
}

// Pending and quarantined event counts for a run
export interface PipelineRow {
  pending: string;
  quarantined: string;
  oldest_pending_age_ms: string | null;
}
