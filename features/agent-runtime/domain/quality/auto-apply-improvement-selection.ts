import type { AppliedImprovement } from './applied-improvement.js';
import type { ImprovementPolicy } from './improvement-policy.js';
import {
  AutoApplyEvaluationMoment,
  autoApplyEligibility,
} from './improvement-policy.js';
import type { ImprovementProposal } from './improvement-proposal.js';
import {
  QualityProfile,
  type WorkflowQualityProfile,
} from './workflow-quality-profile.js';

export interface AutoApplyImprovementSelectionInput {
  readonly profile: WorkflowQualityProfile;
  readonly recentImprovements: readonly AppliedImprovement[];
  readonly policy: ImprovementPolicy;
  readonly evaluatedAt?: Date;
}

export interface OptionalAutoApplyImprovementSelectionInput {
  readonly profile?: WorkflowQualityProfile;
  readonly recentImprovements: readonly AppliedImprovement[];
  readonly policy: ImprovementPolicy;
  readonly evaluatedAt?: Date;
}

export interface AutoApplyImprovementSelectionSnapshot {
  readonly applied: readonly string[];
  readonly skipped: readonly string[];
}

export class AutoApplyImprovementSelectionOutcome {
  private constructor(private readonly value: AutoApplyImprovementSelectionSnapshot) {}

  static from(snapshot: AutoApplyImprovementSelectionSnapshot): AutoApplyImprovementSelectionOutcome {
    return new AutoApplyImprovementSelectionOutcome({
      applied: [...snapshot.applied],
      skipped: [...snapshot.skipped],
    });
  }

  static empty(): AutoApplyImprovementSelectionOutcome {
    return AutoApplyImprovementSelectionOutcome.from({
      applied: [],
      skipped: [],
    });
  }

  hasAppliedProposals(): boolean {
    return this.value.applied.length > 0;
  }

  hasSkippedProposals(): boolean {
    return this.value.skipped.length > 0;
  }

  appliedProposalIds(): readonly string[] {
    return [...this.value.applied];
  }

  skippedProposalIds(): readonly string[] {
    return [...this.value.skipped];
  }

  snapshot(): AutoApplyImprovementSelectionSnapshot {
    return {
      applied: this.appliedProposalIds(),
      skipped: this.skippedProposalIds(),
    };
  }
}

export class AutoApplyEvaluationDay {
  private constructor(private readonly evaluatedAtValue: Date) {}

  static from(evaluatedAt: Date): AutoApplyEvaluationDay {
    return new AutoApplyEvaluationDay(new Date(evaluatedAt));
  }

  appliedImprovementsFrom(
    improvements: readonly AppliedImprovement[],
  ): readonly AppliedImprovement[] {
    return improvements
      .filter(improvement => this.sameDayAs(improvement.appliedAt))
      .map(cloneAppliedImprovement);
  }

  lastAppliedAtFrom(
    improvements: readonly AppliedImprovement[],
  ): Date | null {
    return improvements.length > 0
      ? new Date(improvements[0]!.appliedAt)
      : null;
  }

  private sameDayAs(appliedAt: Date): boolean {
    return appliedAt.toDateString() === this.evaluatedAtValue.toDateString();
  }
}

export class AutoApplyImprovementSelection {
  private constructor(private readonly input: OptionalAutoApplyImprovementSelectionInput) {}

  static from(input: AutoApplyImprovementSelectionInput): AutoApplyImprovementSelection {
    return new AutoApplyImprovementSelection(input);
  }

  static fromOptionalProfile(input: OptionalAutoApplyImprovementSelectionInput): AutoApplyImprovementSelection {
    return new AutoApplyImprovementSelection(input);
  }

  selection(): AutoApplyImprovementSelectionOutcome {
    if (!this.input.profile) return AutoApplyImprovementSelectionOutcome.empty();

    const evaluatedAt = this.evaluatedAt();
    const evaluationDay = AutoApplyEvaluationDay.from(evaluatedAt);
    const appliedToday = evaluationDay.appliedImprovementsFrom(this.input.recentImprovements);
    const lastAppliedAt = evaluationDay.lastAppliedAtFrom(appliedToday);
    const applied: string[] = [];
    const skipped: string[] = [];

    const settleableProposals = QualityProfile.rehydrate(this.input.profile).settleableProposals();

    for (const proposal of settleableProposals.proposals()) {
      const appliedTodayCount = appliedToday.length + applied.length;
      const eligibility = this.eligibilityFor(proposal, appliedTodayCount, lastAppliedAt, evaluatedAt);
      if (eligibility.eligible()) {
        applied.push(proposal.id);
        continue;
      }
      skipped.push(proposal.id);
    }

    return AutoApplyImprovementSelectionOutcome.from({ applied, skipped });
  }

  select(): AutoApplyImprovementSelectionSnapshot {
    return this.selection().snapshot();
  }

  private eligibilityFor(
    proposal: ImprovementProposal,
    appliedTodayCount: number,
    lastAppliedAt: Date | null,
    evaluatedAt: Date,
  ) {
    return autoApplyEligibility(
      proposal,
      this.input.policy,
      appliedTodayCount,
      lastAppliedAt,
      evaluatedAt,
    );
  }

  private evaluatedAt(): Date {
    return this.input.evaluatedAt
      ? AutoApplyEvaluationMoment.from(this.input.evaluatedAt).evaluatedAt()
      : AutoApplyEvaluationMoment.now().evaluatedAt();
  }
}

function cloneAppliedImprovement(improvement: AppliedImprovement): AppliedImprovement {
  return {
    ...improvement,
    appliedAt: new Date(improvement.appliedAt),
    signalIds: [...improvement.signalIds],
    rollbackSnapshot: cloneUnknown(improvement.rollbackSnapshot) as AppliedImprovement['rollbackSnapshot'],
  };
}

function cloneUnknown(value: unknown): unknown {
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) return value.map(cloneUnknown);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
}
