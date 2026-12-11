import { EventEmitter } from 'events';
import { ProjectorSignal } from '../interfaces/projectorSignal';
import { PROJECTOR_KICK_EVENT } from '../utils/constants/live';

// In-process signal; with several instances this would be LISTEN/NOTIFY
export const createInProcessProjectorSignal = (): ProjectorSignal => {
  const emitter = new EventEmitter();
  return {
    kick: target => {
      emitter.emit(PROJECTOR_KICK_EVENT, target);
    },
    onKick: listener => {
      emitter.on(PROJECTOR_KICK_EVENT, listener);
      return () => emitter.off(PROJECTOR_KICK_EVENT, listener);
    },
  };
};

// Shared instance for ingest and the projector
export const projectorSignal = createInProcessProjectorSignal();
