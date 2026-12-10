import { EventEmitter } from 'events';
import { LiveBus } from '../interfaces/live-bus';

const RUN_CHANGED = 'run-changed';

export const createInProcessLiveBus = (): LiveBus => {
  const emitter = new EventEmitter();
  // One listener per open dashboard stream; the default cap of 10 is too low.
  emitter.setMaxListeners(0);
  return {
    publishRunChanged: run => {
      emitter.emit(RUN_CHANGED, run);
    },
    onRunChanged: listener => {
      emitter.on(RUN_CHANGED, listener);
      return () => emitter.off(RUN_CHANGED, listener);
    },
  };
};

export const liveBus = createInProcessLiveBus();
