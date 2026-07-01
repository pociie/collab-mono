export type CollaborationStateSnapshot =
  | 'planning'
  | 'ready'
  | 'blocked'
  | 'materialized'
  | 'completed';

export class CollaborationState {
  private constructor(private readonly value: CollaborationStateSnapshot) {}

  static planning(): CollaborationState {
    return new CollaborationState('planning');
  }

  static fromSnapshot(snapshot: CollaborationStateSnapshot): CollaborationState {
    return new CollaborationState(snapshot);
  }

  markReady(): CollaborationState {
    return new CollaborationState('ready');
  }

  isReady(): boolean {
    return this.value === 'ready';
  }

  toSnapshot(): CollaborationStateSnapshot {
    return this.value;
  }
}

