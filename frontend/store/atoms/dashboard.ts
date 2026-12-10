import { atomWithStorage } from 'jotai/utils';

/** Jump to the newest run automatically (on by default for live demos). */
export const followLatestAtom = atomWithStorage('callpulse.followLatest', true);

/** SLA % below which the dashboard raises an alert. */
export const slaThresholdAtom = atomWithStorage('callpulse.slaThreshold', 80);
