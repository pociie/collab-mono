import {
  RequirementRef,
  type RequirementRefSnapshot,
} from './requirement.js';
import {
  RevisionRef,
  type RevisionRefSnapshot,
} from './revision.js';

export type DecisionKind =
  | 'pending'
  | 'proceed'
  | 'needs_approval'
  | 'needs_review'
  | 'needs_negotiation'
  | 'needs_revision'
  | 'blocked';

export interface DecisionSnapshot {
  readonly kind: DecisionKind;
  readonly summary: string;
  readonly requirementRef?: RequirementRefSnapshot;
  readonly revisionRef?: RevisionRefSnapshot;
}

export interface DecisionEffectSnapshot {
  readonly kind: DecisionKind;
  readonly summary: string;
  readonly canProceed: boolean;
  readonly blocks: boolean;
  readonly requiresApproval: boolean;
  readonly requiresReview: boolean;
  readonly requiresNegotiation: boolean;
  readonly requiresRevision: boolean;
}

export class DecisionEffect {
  private constructor(private readonly value: DecisionEffectSnapshot) {}

  static fromDecision(decision: Decision): DecisionEffect {
    return DecisionEffect.fromSnapshot(decision.snapshot());
  }

  static fromSnapshot(snapshot: DecisionSnapshot): DecisionEffect {
    return new DecisionEffect({
      kind: snapshot.kind,
      summary: snapshot.summary,
      canProceed: snapshot.kind === 'proceed',
      blocks: snapshot.kind === 'blocked',
      requiresApproval: snapshot.kind === 'needs_approval',
      requiresReview: snapshot.kind === 'needs_review',
      requiresNegotiation: snapshot.kind === 'needs_negotiation',
      requiresRevision: snapshot.kind === 'needs_revision',
    });
  }

  kind(): DecisionKind {
    return this.value.kind;
  }

  summary(): string {
    return this.value.summary;
  }

  canProceed(): boolean {
    return this.value.canProceed;
  }

  blocks(): boolean {
    return this.value.blocks;
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  requiresReview(): boolean {
    return this.value.requiresReview;
  }

  requiresNegotiation(): boolean {
    return this.value.requiresNegotiation;
  }

  requiresRevision(): boolean {
    return this.value.requiresRevision;
  }

  snapshot(): DecisionEffectSnapshot {
    return { ...this.value };
  }
}

export class Decision {
  private constructor(
    private readonly kindValue: DecisionKind,
    private readonly summaryValue: string,
    private readonly requirementRefValue?: RequirementRef,
    private readonly revisionRefValue?: RevisionRef,
  ) {}

  static pending(): Decision {
    return new Decision('pending', 'Gate decision is pending.');
  }

  static proceed(summary = 'Gate permits progress.'): Decision {
    return new Decision('proceed', summary);
  }

  static needsApproval(requirementRef: RequirementRef): Decision {
    return new Decision('needs_approval', 'Gate requires approval.', requirementRef);
  }

  static needsReview(requirementRef: RequirementRef): Decision {
    return new Decision('needs_review', 'Gate requires review.', requirementRef);
  }

  static needsNegotiation(requirementRef: RequirementRef): Decision {
    return new Decision('needs_negotiation', 'Gate requires negotiation.', requirementRef);
  }

  static needsRevision(revisionRef: RevisionRef): Decision {
    return new Decision('needs_revision', 'Gate requires revision.', undefined, revisionRef);
  }

  static blocked(summary: string): Decision {
    const normalized = summary.trim();
    if (!normalized) {
      throw new Error('Blocking gate decision requires a summary.');
    }
    return new Decision('blocked', normalized);
  }

  static fromSnapshot(snapshot: DecisionSnapshot): Decision {
    return new Decision(
      snapshot.kind,
      snapshot.summary,
      snapshot.requirementRef
        ? RequirementRef.fromSnapshot(snapshot.requirementRef)
        : undefined,
      snapshot.revisionRef
        ? RevisionRef.fromSnapshot(snapshot.revisionRef)
        : undefined,
    );
  }

  effect(): DecisionEffect {
    return DecisionEffect.fromDecision(this);
  }

  canProceed(): boolean {
    return this.effect().canProceed();
  }

  blocks(): boolean {
    return this.effect().blocks();
  }

  requiresApproval(): boolean {
    return this.effect().requiresApproval();
  }

  requiresReview(): boolean {
    return this.effect().requiresReview();
  }

  requiresNegotiation(): boolean {
    return this.effect().requiresNegotiation();
  }

  requiresRevision(): boolean {
    return this.effect().requiresRevision();
  }

  kind(): DecisionKind {
    return this.kindValue;
  }

  summary(): string {
    return this.summaryValue;
  }

  snapshot(): DecisionSnapshot {
    return {
      kind: this.kindValue,
      summary: this.summaryValue,
      requirementRef: this.requirementRefValue?.snapshot(),
      revisionRef: this.revisionRefValue?.snapshot(),
    };
  }
}
