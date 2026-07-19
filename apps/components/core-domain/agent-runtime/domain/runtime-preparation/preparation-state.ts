export type PreparationStateKind =
  | 'waiting'
  | 'admitted'
  | 'ready'
  | 'interrupted'
  | 'blocked';

export interface PreparationStateSnapshot {
  readonly kind: PreparationStateKind;
  readonly reason?: string;
}

export class PreparationState {
  private constructor(
    private readonly kind: PreparationStateKind,
    private readonly reason?: string,
  ) {}

  static waiting(): PreparationState {
    return new PreparationState('waiting');
  }

  static admitted(): PreparationState {
    return new PreparationState('admitted');
  }

  static ready(): PreparationState {
    return new PreparationState('ready');
  }

  static interrupted(reason: string): PreparationState {
    return new PreparationState('interrupted', reason);
  }

  static blocked(reason: string): PreparationState {
    return new PreparationState('blocked', reason);
  }

  static fromSnapshot(snapshot: PreparationStateSnapshot): PreparationState {
    return new PreparationState(snapshot.kind, snapshot.reason);
  }

  isWaiting(): boolean {
    return this.kind === 'waiting';
  }

  isAdmitted(): boolean {
    return this.kind === 'admitted';
  }

  isReady(): boolean {
    return this.kind === 'ready';
  }

  blocksPreparation(): boolean {
    return this.kind === 'blocked' || this.kind === 'interrupted';
  }

  snapshot(): PreparationStateSnapshot {
    return {
      kind: this.kind,
      reason: this.reason,
    };
  }
}
