import {
  StepRef,
} from './step.js';

export interface CheckpointSnapshot {
  readonly id: string;
  readonly stepRef: string;
  readonly kind: 'review' | 'consensus' | 'validation' | 'handoff';
  readonly reason: string;
}

export class Checkpoint {
  private constructor(private readonly snapshot: CheckpointSnapshot) {}

  static forStep(snapshot: CheckpointSnapshot): Checkpoint {
    return new Checkpoint({ ...snapshot });
  }

  static rehydrate(snapshot: CheckpointSnapshot): Checkpoint {
    return new Checkpoint({ ...snapshot });
  }

  stepRef(): StepRef {
    return StepRef.of(this.snapshot.stepRef);
  }

  toSnapshot(): CheckpointSnapshot {
    return { ...this.snapshot };
  }
}

