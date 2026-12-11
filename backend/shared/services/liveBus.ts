import { EventEmitter } from 'events';
import { LiveBus } from '../interfaces/liveBus';
import { RUN_CHANGED_EVENT } from '../utils/constants/live';

// In-process bus; one listener per open dashboard stream, so the default cap of 10 is lifted
export const createInProcessLiveBus = (): LiveBus => {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);
  return {
    publishRunChanged: run => {
      emitter.emit(RUN_CHANGED_EVENT, run);
    },
    onRunChanged: listener => {
      emitter.on(RUN_CHANGED_EVENT, listener);
      return () => emitter.off(RUN_CHANGED_EVENT, listener);
    },
  };
};

// Shared instance for the projector and the SSE hub
export const liveBus = createInProcessLiveBus();
