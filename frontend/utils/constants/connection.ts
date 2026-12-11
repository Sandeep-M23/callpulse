import { ConnectionStateStyle } from '@/@types/components/shared.types';
import { ConnectionState } from '@/@types/hooks/liveRun.types';

// Label, hint and badge styles for each live connection state.
export const CONNECTION_STATES: Record<ConnectionState, ConnectionStateStyle> =
  {
    idle: {
      label: 'Waiting',
      hint: 'No run yet; checking for new runs every few seconds',
      segment: 'bg-muted text-status-neutral-text',
      dot: 'bg-status-neutral',
      ping: false,
    },
    connecting: {
      label: 'Connecting',
      hint: 'Opening the live connection to the server',
      segment: 'bg-muted text-status-neutral-text',
      dot: 'bg-status-neutral animate-pulse',
      ping: false,
    },
    live: {
      label: 'Live',
      hint: 'Updates appear the moment new call events arrive',
      segment: 'bg-status-good/12 text-status-good-text',
      dot: 'bg-status-good',
      ping: true,
    },
    reconnecting: {
      label: 'Reconnecting',
      hint: 'The live connection dropped; reconnecting now',
      segment: 'bg-status-warning/15 text-status-warning-text',
      dot: 'bg-status-warning animate-pulse',
      ping: false,
    },
    polling: {
      label: 'Delayed',
      hint: 'Live connection unavailable; refreshing every few seconds instead',
      segment: 'bg-status-warning/15 text-status-warning-text',
      dot: 'bg-status-warning',
      ping: false,
    },
  };
