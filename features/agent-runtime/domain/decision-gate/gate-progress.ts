import type {
  Decision,
} from './decision.js';
import type {
  Requirement,
} from './requirement.js';
import {
  RequirementFulfillmentSet,
} from './requirement.js';

export interface GateProgressSnapshot {
  readonly kind: 'proceeding' | 'waiting';
  readonly canProceed: boolean;
  readonly reasons: readonly string[];
}

export class GateProgress {
  private constructor(
    private readonly kindValue: 'proceeding' | 'waiting',
    private readonly reasonValues: readonly string[],
  ) {}

  static assess(input: {
    readonly decision: Decision;
    readonly requirements: readonly Requirement[];
  }): GateProgress {
    const fulfillments = RequirementFulfillmentSet.fromRequirements(input.requirements);

    if (fulfillments.hasOpenBlockingRequirement()) {
      return GateProgress.waiting(fulfillments.openBlockingSummaries());
    }

    const decisionEffect = input.decision.effect();
    if (!decisionEffect.canProceed()) {
      return GateProgress.waiting([decisionEffect.summary()]);
    }

    return GateProgress.proceeding();
  }

  static proceeding(): GateProgress {
    return new GateProgress('proceeding', []);
  }

  static waiting(reasons: readonly string[]): GateProgress {
    return new GateProgress('waiting', [...reasons]);
  }

  canProceed(): boolean {
    return this.kindValue === 'proceeding';
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  primaryReason(): string | undefined {
    return this.reasonValues[0];
  }

  snapshot(): GateProgressSnapshot {
    return {
      kind: this.kindValue,
      canProceed: this.canProceed(),
      reasons: this.reasons(),
    };
  }

}
