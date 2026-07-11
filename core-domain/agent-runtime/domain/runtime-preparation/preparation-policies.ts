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
  readonly policyInputs?: readonly RuntimePreparationPolicyInputSnapshot[];
}

export interface RuntimePreparationPolicyInputSnapshot {
  readonly kind: 'skill_package';
  readonly packageRef: string;
  readonly name?: string;
  readonly policy: 'readiness_review_required';
  readonly summary: string;
}

export interface RuntimePreparationSkillPackagePolicyInput {
  readonly packageRef: string;
  readonly name?: string;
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
  | 'review_required'
  | 'blocked_by_issue'
  | 'state_not_ready'
  | 'missing_configuration';

export class PreparationPackageDecision {
  private constructor(
    private readonly kindValue: PreparationPackageDecisionKind,
    private readonly reasonValues: readonly string[],
    private readonly policyInputValues: readonly RuntimePreparationPolicyInput[] = [],
  ) {}

  static accepted(
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return new PreparationPackageDecision('accepted', [], policyInputs);
  }

  static rejected(
    reasons: readonly string[],
    kind: Exclude<PreparationPackageDecisionKind, 'accepted'> = 'blocked_by_issue',
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return new PreparationPackageDecision(kind, [...reasons], policyInputs);
  }

  static blockedByIssue(
    reasons: readonly string[],
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return PreparationPackageDecision.rejected(reasons, 'blocked_by_issue', policyInputs);
  }

  static reviewRequired(
    reasons: readonly string[],
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return PreparationPackageDecision.rejected(reasons, 'review_required', policyInputs);
  }

  static stateNotReady(
    reason: string,
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return PreparationPackageDecision.rejected([reason], 'state_not_ready', policyInputs);
  }

  static missingConfiguration(
    reason: string,
    policyInputs: readonly RuntimePreparationPolicyInput[] = [],
  ): PreparationPackageDecision {
    return PreparationPackageDecision.rejected([reason], 'missing_configuration', policyInputs);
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

  reviewRequired(): boolean {
    return this.kindValue === 'review_required';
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

  policyInputs(): readonly RuntimePreparationPolicyInput[] {
    return [...this.policyInputValues];
  }

  snapshot(): PreparationPackageDecisionSnapshot {
    const policyInputs = this.policyInputs().map(policyInput => policyInput.snapshot());
    const snapshot: PreparationPackageDecisionSnapshot = {
      kind: this.kindValue,
      accepted: this.accepted(),
      reasons: [...this.reasonValues],
    };
    if (policyInputs.length > 0) {
      return {
        ...snapshot,
        policyInputs,
      };
    }
    return snapshot;
  }
}

export class RuntimePreparationPolicyInput {
  private constructor(private readonly value: RuntimePreparationPolicyInputSnapshot) {}

  static skillPackage(
    input: RuntimePreparationSkillPackagePolicyInput,
  ): RuntimePreparationPolicyInput {
    const packageRef = input.packageRef.trim();
    if (!packageRef) {
      throw new Error('Runtime preparation policy input requires a packageRef.');
    }

    const name = input.name?.trim() || undefined;
    const label = name ?? packageRef;
    return new RuntimePreparationPolicyInput({
      kind: 'skill_package',
      packageRef,
      name,
      policy: 'readiness_review_required',
      summary: `Skill package ${label} requires runtime preparation readiness review.`,
    });
  }

  static fromSnapshot(snapshot: RuntimePreparationPolicyInputSnapshot): RuntimePreparationPolicyInput {
    return new RuntimePreparationPolicyInput({ ...snapshot });
  }

  snapshot(): RuntimePreparationPolicyInputSnapshot {
    return { ...this.value };
  }

  requiresReadinessReview(): boolean {
    return this.value.policy === 'readiness_review_required';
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
    readonly policyInputs?: readonly RuntimePreparationPolicyInput[];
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
    readonly policyInputs?: readonly RuntimePreparationPolicyInput[];
  }): PreparationPackageDecision {
    const review = PreparationPackageAcceptanceReview.from(input);
    const policyInputs = input.policyInputs ?? [];

    if (review.blockedByRecordedIssue()) {
      return PreparationPackageDecision.blockedByIssue(review.issueSummaries(), policyInputs);
    }

    if (!review.stateAllowsPackagePreparation()) {
      return PreparationPackageDecision.stateNotReady(review.stateRejectionReason(), policyInputs);
    }

    if (!review.requiredConfigurationPresent()) {
      return PreparationPackageDecision.missingConfiguration(
        'Configuration is required before runtime package preparation.',
        policyInputs,
      );
    }

    const reviewRequiredInputs = policyInputs.filter(policyInput => (
      policyInput.requiresReadinessReview()
    ));
    if (reviewRequiredInputs.length > 0) {
      return PreparationPackageDecision.reviewRequired(
        reviewRequiredInputs.map(policyInput => policyInput.snapshot().summary),
        policyInputs,
      );
    }

    return PreparationPackageDecision.accepted(policyInputs);
  }
}
