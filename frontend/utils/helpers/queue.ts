import { WaitingCall } from '@/@types/api/runs.types';
import { NO_QUEUE } from '@/utils/constants/queue';
import { SLA_MS } from '@/utils/constants/sla';

// Queue of a call, or NO_QUEUE when it has none.
export const queueOf = (call: WaitingCall) => call.queue ?? NO_QUEUE;

// Distinct queues among the calls, sorted.
export const queueNames = (calls: WaitingCall[]) =>
  [...new Set(calls.map(queueOf))].sort();

// Number of calls waiting in the given queue.
export const countInQueue = (calls: WaitingCall[], queue: string) =>
  calls.filter((c) => queueOf(c) === queue).length;

// "sales" → "Sales"; calls without a queue → "No queue".
export const queueLabel = (queue: string) =>
  queue === NO_QUEUE ? 'No queue' : queue[0].toUpperCase() + queue.slice(1);

// How long a call has waited so far, or null when unknown.
export const waitOf = (call: WaitingCall, clockMs: number | null) =>
  call.queuedAtMs !== null && clockMs !== null
    ? clockMs - call.queuedAtMs
    : null;

// Share of the SLA used so far, 0–100.
export const slaFillPercent = (wait: number | null) =>
  wait === null ? 0 : Math.min(wait / SLA_MS, 1) * 100;
