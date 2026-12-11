// The run that just received an event
export interface ProjectorKick {
  accountId: string;
  runId: string;
}

// Wakes the projector after an event is stored; a lost kick is harmless because the event row is the job
export interface ProjectorSignal {
  kick(target: ProjectorKick): void;
  onKick(listener: (target: ProjectorKick) => void): () => void;
}
