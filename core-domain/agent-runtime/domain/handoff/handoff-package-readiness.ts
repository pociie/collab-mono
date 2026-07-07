import type {
  HandoffPackageStatus,
} from './handoff-package.js';

export interface HandoffPackageReadinessSnapshot {
  readonly status: HandoffPackageStatus;
  readonly ready: boolean;
  readonly needsContext: boolean;
  readonly requiresApproval: boolean;
  readonly blockers: readonly string[];
}

export interface HandoffPackageReadinessInput {
  readonly status: HandoffPackageStatus;
  readonly blockers?: readonly string[];
}

export class HandoffPackageReadiness {
  private constructor(private readonly value: HandoffPackageReadinessSnapshot) {}

  static from(input: HandoffPackageReadinessInput): HandoffPackageReadiness {
    return new HandoffPackageReadiness({
      status: input.status,
      ready: input.status === 'ready',
      needsContext: input.status === 'needs_context',
      requiresApproval: input.status === 'needs_approval',
      blockers: [...(input.blockers ?? [])],
    });
  }

  ready(): boolean {
    return this.value.ready;
  }

  status(): HandoffPackageStatus {
    return this.value.status;
  }

  needsContext(): boolean {
    return this.value.needsContext;
  }

  blocked(): boolean {
    return this.value.status === 'blocked';
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  blockers(): readonly string[] {
    return [...this.value.blockers];
  }

  snapshot(): HandoffPackageReadinessSnapshot {
    return {
      status: this.value.status,
      ready: this.value.ready,
      needsContext: this.value.needsContext,
      requiresApproval: this.value.requiresApproval,
      blockers: [...this.value.blockers],
    };
  }
}
