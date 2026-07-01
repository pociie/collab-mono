import {
  PreparationIssue,
  PreparationIssueReview,
} from './preparation-issue.js';
import {
  PreparationMaterialPresence,
  type PreparationMaterialSlot,
  type PreparationMaterialSnapshot,
} from './preparation-material.js';
import type {
  PreparationStateSnapshot,
} from './preparation-state.js';

export interface PreparationCompletenessInput {
  readonly material: PreparationMaterialSnapshot;
  readonly required?: readonly PreparationMaterialSlot[];
}

export interface PreparationPackageDecisionSnapshot {
  readonly kind: PreparationPackageDecisionKind;
  readonly accepted: boolean;
  readonly reasons: readonly string[];
}

export interface PreparationPackageAcceptanceReviewSnapshot {
  readonly blockingIssuePresent: boolean;
  readonly issueSummaries: readonly string[];
  readonly stateAllowsPackagePreparation: boolean;
  readonly stateRejectionReason?: string;
  readonly requiredConfigurationPresent: boolean;
}

export type PreparationPackageDecisionKind =
  | 'accepted'
  | 'blocked_by_issue'
  | 'state_not_ready'
  | 'missing_configuration';

export class PreparationPackageDecision {
  private constructor(
    private readonly kindValue: PreparationPackageDecisionKind,
    private readonly reasonValues: readonly string[],
  ) {}

  static accepted(): PreparationPackageDecision {
    return new PreparationPackageDecision('accepted', []);
  }

  static rejected(
    reasons: readonly string[],
    kind: Exclude<PreparationPackageDecisionKind, 'accepted'> = 'blocked_by_issue',
  ): PreparationPackageDecision {
    return new PreparationPackageDecision(kind, [...reasons]);
  }

  static blockedByIssue(reasons: readonly string[]): PreparationPackageDecision {
    return PreparationPackageDecision.rejected(reasons, 'blocked_by_issue');
  }

  static stateNotReady(reason: string): PreparationPackageDecision {
    return PreparationPackageDecision.rejected([reason], 'state_not_ready');
  }

  static missingConfiguration(reason: string): PreparationPackageDecision {
    return PreparationPackageDecision.rejected([reason], 'missing_configuration');
  }

  kind(): PreparationPackageDecisionKind {
    return this.kindValue;
  }

  accepted(): boolean {
    return this.kindValue === 'accepted';
  }

  blockedByIssue(): boolean {
    return this.kindValue === 'blocked_by_issue';
  }

  stateNotReady(): boolean {
    return this.kindValue === 'state_not_ready';
  }

  missingConfiguration(): boolean {
    return this.kindValue === 'missing_configuration';
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  snapshot(): PreparationPackageDecisionSnapshot {
    return {
      kind: this.kindValue,
      accepted: this.accepted(),
      reasons: [...this.reasonValues],
    };
  }
}

export class PreparationPackageAcceptanceReview {
  private constructor(
    private readonly issueReview: PreparationIssueReview,
    private readonly stateReadiness: PreparationStatePackageReadiness,
    private readonly materialPresence: PreparationMaterialPresence,
  ) {}

  static from(input: {
    readonly state: PreparationStateSnapshot;
    readonly material: PreparationMaterialSnapshot;
    readonly issues: readonly PreparationIssue[];
  }): PreparationPackageAcceptanceReview {
    return new PreparationPackageAcceptanceReview(
      PreparationIssueReview.from(input.issues),
      PreparationStatePackageReadiness.fromSnapshot(input.state),
      PreparationMaterialPresence.fromSnapshot(input.material, ['configuration']),
    );
  }

  blockedByRecordedIssue(): boolean {
    return this.hasBlockingIssue();
  }

  issueSummaries(): readonly string[] {
    return this.issueReview.summaries();
  }

  stateAllowsPackagePreparation(): boolean {
    return this.stateReadiness.allowsPackagePreparation();
  }

  stateRejectionReason(): string {
    return this.stateReadiness.rejectionReason();
  }

  requiredConfigurationPresent(): boolean {
    return this.materialPresence.hasConfiguration();
  }

  snapshot(): PreparationPackageAcceptanceReviewSnapshot {
    return {
      blockingIssuePresent: this.blockedByRecordedIssue(),
      issueSummaries: this.issueSummaries(),
      stateAllowsPackagePreparation: this.stateAllowsPackagePreparation(),
      stateRejectionReason: this.stateAllowsPackagePreparation()
        ? undefined
        : this.stateRejectionReason(),
      requiredConfigurationPresent: this.requiredConfigurationPresent(),
    };
  }

  private hasBlockingIssue(): boolean {
    return this.issueReview.hasBlockingIssue();
  }
}

class PreparationStatePackageReadiness {
  private constructor(private readonly stateValue: PreparationStateSnapshot) {}

  static fromSnapshot(snapshot: PreparationStateSnapshot): PreparationStatePackageReadiness {
    return new PreparationStatePackageReadiness({ ...snapshot });
  }

  allowsPackagePreparation(): boolean {
    return this.stateValue.kind === 'ready';
  }

  rejectionReason(): string {
    return `Runtime preparation is ${this.stateValue.kind}.`;
  }
}

export interface PreparationCompletenessPolicy {
  inspect(input: PreparationCompletenessInput): readonly PreparationIssue[];
}

export interface PreparationPackagePolicy {
  accept(input: {
    readonly state: PreparationStateSnapshot;
    readonly material: PreparationMaterialSnapshot;
    readonly issues: readonly PreparationIssue[];
  }): PreparationPackageDecision;
}

const defaultRequired: readonly PreparationMaterialSlot[] = [
  'plan',
  'configuration',
];

export class DefaultPreparationCompletenessPolicy implements PreparationCompletenessPolicy {
  inspect(input: PreparationCompletenessInput): readonly PreparationIssue[] {
    const required = input.required ?? defaultRequired;
    return PreparationMaterialPresence.fromSnapshot(input.material, required)
      .missing()
      .map(slot => PreparationIssue.missingMaterial(slot));
  }
}

export class DefaultPreparationPackagePolicy implements PreparationPackagePolicy {
  accept(input: {
    readonly state: PreparationStateSnapshot;
    readonly material: PreparationMaterialSnapshot;
    readonly issues: readonly PreparationIssue[];
  }): PreparationPackageDecision {
    const review = PreparationPackageAcceptanceReview.from(input);

    if (review.blockedByRecordedIssue()) {
      return PreparationPackageDecision.blockedByIssue(review.issueSummaries());
    }

    if (!review.stateAllowsPackagePreparation()) {
      return PreparationPackageDecision.stateNotReady(review.stateRejectionReason());
    }

    if (!review.requiredConfigurationPresent()) {
      return PreparationPackageDecision.missingConfiguration('Configuration is required before runtime package preparation.');
    }

    return PreparationPackageDecision.accepted();
  }
}
