import { ProjectorSignal } from './projectorSignal';

// How the projector is woken and how often it polls while traffic is recent
export interface ProjectorOptions {
  signal: ProjectorSignal;
  pollMs: number;
  idleAfterMs: number;
}

// Lifecycle of the projector worker
export interface Projector {
  start(): void;
  stop(): Promise<void>;
  whenIdle(): Promise<void>;
}
