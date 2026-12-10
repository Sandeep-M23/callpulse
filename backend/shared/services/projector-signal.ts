import { EventEmitter } from 'events';
import { ProjectorSignal } from '../interfaces/projector-signal';

const KICK = 'kick';

export const createInProcessProjectorSignal = (): ProjectorSignal => {
  const emitter = new EventEmitter();
  return {
    kick: target => {
      emitter.emit(KICK, target);
    },
    onKick: listener => {
      emitter.on(KICK, listener);
      return () => emitter.off(KICK, listener);
    },
  };
};

export const projectorSignal = createInProcessProjectorSignal();
