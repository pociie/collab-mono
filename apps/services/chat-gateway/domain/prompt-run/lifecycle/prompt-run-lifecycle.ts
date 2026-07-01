export type PromptRunLifecycleStatus =
  | 'queued'
  | 'running'
  | 'waiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type PromptRunLifecycleProjectionBucket =
  | 'active'
  | 'recent_completed'
  | 'recent_failed'
  | 'hidden';

export class PromptRunLifecycle {
  private constructor(private readonly status: PromptRunLifecycleStatus) {}

  static at(status: PromptRunLifecycleStatus): PromptRunLifecycle {
    return new PromptRunLifecycle(status);
  }

  qualityObservationState(): PromptRunQualityObservationState {
    return PromptRunQualityObservationState.fromStatus(this.status);
  }

  projectionState(): PromptRunLifecycleProjectionState {
    return PromptRunLifecycleProjectionState.fromStatus(this.status);
  }

  cancellationState(): PromptRunLifecycleCancellationState {
    return PromptRunLifecycleCancellationState.fromStatus(this.status);
  }
}

export type PromptRunQualityObservationStep =
  | {
      readonly kind: 'capture';
      readonly status: PromptRunLifecycleStatus;
    }
  | {
      readonly kind: 'skip';
      readonly status: PromptRunLifecycleStatus;
    };

export class PromptRunQualityObservationState {
  private constructor(private readonly status: PromptRunLifecycleStatus) {}

  static fromStatus(status: PromptRunLifecycleStatus): PromptRunQualityObservationState {
    return new PromptRunQualityObservationState(status);
  }

  step(): PromptRunQualityObservationStep {
    return this.isTerminal() || this.status === 'waiting_approval'
      ? { kind: 'capture', status: this.status }
      : { kind: 'skip', status: this.status };
  }

  private isTerminal(): boolean {
    return this.status === 'completed' || this.status === 'failed' || this.status === 'cancelled';
  }
}

export class PromptRunLifecycleProjectionState {
  private constructor(private readonly status: PromptRunLifecycleStatus) {}

  static fromStatus(status: PromptRunLifecycleStatus): PromptRunLifecycleProjectionState {
    return new PromptRunLifecycleProjectionState(status);
  }

  bucket(): PromptRunLifecycleProjectionBucket {
    if (this.status === 'queued' || this.status === 'running' || this.status === 'waiting_approval') {
      return 'active';
    }
    if (this.status === 'completed') return 'recent_completed';
    if (this.status === 'failed') return 'recent_failed';
    return 'hidden';
  }

  belongsToActiveSnapshot(): boolean {
    return this.bucket() === 'active';
  }

  belongsToRecentCompletedSnapshot(): boolean {
    return this.bucket() === 'recent_completed';
  }

  belongsToRecentFailedSnapshot(): boolean {
    return this.bucket() === 'recent_failed';
  }
}

export class PromptRunLifecycleCancellationState {
  private constructor(private readonly status: PromptRunLifecycleStatus) {}

  static fromStatus(status: PromptRunLifecycleStatus): PromptRunLifecycleCancellationState {
    return new PromptRunLifecycleCancellationState(status);
  }

  preventsFurtherWork(): boolean {
    return this.status === 'cancelled';
  }
}
