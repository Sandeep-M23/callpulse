import { atomWithStorage } from 'jotai/utils';

// Jump to the newest run automatically (on by default for live demos).
export const followLatestAtom = atomWithStorage('callpulse.followLatest', true);

// SLA % below which the dashboard raises an alert.
export const slaThresholdAtom = atomWithStorage('callpulse.slaThreshold', 80);

// Run picked by hand, used while not following the latest; kept out of the URL.
export const selectedRunAtom = atomWithStorage<string | null>(
  'callpulse.selectedRun',
  null
);
