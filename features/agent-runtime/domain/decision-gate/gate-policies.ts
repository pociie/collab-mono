import type {
  GateSnapshot,
} from './gate.js';
import {
  DecisionEffect,
} from './decision.js';
import {
  RequirementFulfillmentSet,
} from './requirement.js';

export interface GateProgressDecisionSnapshot {
  readonly kind: GateProgressDecisionKind;
  readonly accepted: boolean;
  readonly reasons: readonly string[];
}

export type GateProgressDecisionKind =
  | 'accepted'
  | 'open_blocking_requirement'
  | 'decision_waiting';

export class GateProgressDecision {
  private constructor(
    private readonly kindValue: GateProgressDecisionKind,
    private readonly reasonValues: readonly string[],
  ) {}

  static accepted(): GateProgressDecision {
    return new GateProgressDecision('accepted', []);
  }

  static rejected(
    reasons: readonly string[],
    kind: Exclude<GateProgressDecisionKind, 'accepted'> = 'decision_waiting',
  ): GateProgressDecision {
    return new GateProgressDecision(kind, [...reasons]);
  }

  static openBlockingRequirement(reasons: readonly string[]): GateProgressDecision {
    return GateProgressDecision.rejected(reasons, 'open_blocking_requirement');
  }

  static decisionWaiting(reason: string): GateProgressDecision {
    return GateProgressDecision.rejected([reason], 'decision_waiting');
  }

  kind(): GateProgressDecisionKind {
    return this.kindValue;
  }

  accepted(): boolean {
    return this.kindValue === 'accepted';
  }

  openBlockingRequirement(): boolean {
    return this.kindValue === 'open_blocking_requirement';
  }

  decisionWaiting(): boolean {
    return this.kindValue === 'decision_waiting';
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  snapshot(): GateProgressDecisionSnapshot {
    return {
      kind: this.kindValue,
      accepted: this.accepted(),
      reasons: [...this.reasonValues],
    };
  }
}

export interface GateProgressPolicy {
  accept(snapshot: GateSnapshot): GateProgressDecision;
}

export class DefaultGateProgressPolicy implements GateProgressPolicy {
  accept(snapshot: GateSnapshot): GateProgressDecision {
    const fulfillments = RequirementFulfillmentSet.fromSnapshots(snapshot.requirements);

    if (fulfillments.hasOpenBlockingRequirement()) {
      return GateProgressDecision.openBlockingRequirement(fulfillments.openBlockingSummaries());
    }

    const decisionEffect = this.decisionEffect(snapshot);
    if (!decisionEffect.canProceed()) {
      return GateProgressDecision.decisionWaiting(decisionEffect.summary());
    }

    return GateProgressDecision.accepted();
  }

  private decisionEffect(snapshot: GateSnapshot): DecisionEffect {
    return DecisionEffect.fromSnapshot(snapshot.decision);
  }
}
