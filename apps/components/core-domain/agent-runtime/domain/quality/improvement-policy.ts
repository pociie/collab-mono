import type { ImprovementProposal } from './improvement-proposal.js';

export type ImprovementPolicy = {
  readonly autoApplyThreshold: number;
  readonly proposeThreshold: number;
  readonly coolingPeriodHours: number;
  readonly maxAutoApplyPerDay: number;
  readonly requiredObservationCount: number;
  readonly safetyGateAutoApply: false;
};

export const defaultImprovementPolicy: ImprovementPolicy = {
  autoApplyThreshold: 85,
  proposeThreshold: 70,
  coolingPeriodHours: 24,
  maxAutoApplyPerDay: 3,
  requiredObservationCount: 5,
  safetyGateAutoApply: false,
};

const SAFETY_METRIC_IDS = new Set([
  'mission.sequence_cycle',
  'workflow.feedback_resolution_rate',
  'workflow.evidence_missing_refs_ratio',
]);

const isSafetyGateProposal = (proposal: ImprovementProposal): boolean =>
  proposal.signalIds.some(id => isSafetyMetricId(id)) ||
  isManualReviewTargetKind(proposal.target.kind);

const isSafetyMetricId = (metricId: string): boolean =>
  SAFETY_METRIC_IDS.has(metricId);

const MANUAL_REVIEW_TARGET_KINDS = new Set<ImprovementProposal['target']['kind']>([
  'route_governance_policy',
  'validation_depth',
  'loop_skill_package',
  'observation_schema',
]);

const isManualReviewTargetKind = (
  targetKind: ImprovementProposal['target']['kind'],
): boolean => MANUAL_REVIEW_TARGET_KINDS.has(targetKind);

export interface AutoApplyEligibilitySnapshot {
  readonly eligible: boolean;
  readonly reason:
    | 'eligible'
    | 'safety_gate_requires_manual_review'
    | 'confidence_below_threshold'
    | 'daily_limit_reached'
    | 'cooling_period_active';
}

export class AutoApplyEligibility {
  private constructor(private readonly value: AutoApplyEligibilitySnapshot) {}

  static eligible(): AutoApplyEligibility {
    return new AutoApplyEligibility({
      eligible: true,
      reason: 'eligible',
    });
  }

  static safetyGateRequiresManualReview(): AutoApplyEligibility {
    return new AutoApplyEligibility({
      eligible: false,
      reason: 'safety_gate_requires_manual_review',
    });
  }

  static confidenceBelowThreshold(): AutoApplyEligibility {
    return new AutoApplyEligibility({
      eligible: false,
      reason: 'confidence_below_threshold',
    });
  }

  static dailyLimitReached(): AutoApplyEligibility {
    return new AutoApplyEligibility({
      eligible: false,
      reason: 'daily_limit_reached',
    });
  }

  static coolingPeriodActive(): AutoApplyEligibility {
    return new AutoApplyEligibility({
      eligible: false,
      reason: 'cooling_period_active',
    });
  }

  eligible(): boolean {
    return this.value.eligible;
  }

  reason(): AutoApplyEligibilitySnapshot['reason'] {
    return this.value.reason;
  }

  snapshot(): AutoApplyEligibilitySnapshot {
    return { ...this.value };
  }
}

export class AutoApplyEvaluationMoment {
  private constructor(private readonly evaluatedAtValue: Date) {}

  static now(): AutoApplyEvaluationMoment {
    return new AutoApplyEvaluationMoment(new Date());
  }

  static from(evaluatedAt: Date): AutoApplyEvaluationMoment {
    return new AutoApplyEvaluationMoment(new Date(evaluatedAt.getTime()));
  }

  evaluatedAt(): Date {
    return new Date(this.evaluatedAtValue.getTime());
  }
}

export const autoApplyEligibility = (
  proposal: ImprovementProposal,
  policy: ImprovementPolicy,
  appliedTodayCount: number,
  lastAppliedAt: Date | null,
  evaluatedAt: Date = AutoApplyEvaluationMoment.now().evaluatedAt(),
): AutoApplyEligibility => {
  if (isSafetyGateProposal(proposal)) return AutoApplyEligibility.safetyGateRequiresManualReview();
  if (proposal.confidence < policy.autoApplyThreshold) return AutoApplyEligibility.confidenceBelowThreshold();
  if (appliedTodayCount >= policy.maxAutoApplyPerDay) return AutoApplyEligibility.dailyLimitReached();
  if (isCoolingPeriodActive({
    policy,
    lastAppliedAt,
    evaluatedAt,
  })) {
    return AutoApplyEligibility.coolingPeriodActive();
  }
  return AutoApplyEligibility.eligible();
};

const isCoolingPeriodActive = (input: {
  readonly policy: ImprovementPolicy;
  readonly lastAppliedAt: Date | null;
  readonly evaluatedAt: Date;
}): boolean => {
  if (input.lastAppliedAt === null) return false;
  return hoursSince(input.lastAppliedAt, input.evaluatedAt) < input.policy.coolingPeriodHours;
};

const hoursSince = (from: Date, to: Date): number =>
  (to.getTime() - from.getTime()) / (1000 * 60 * 60);

export const autoApplyEligible = (
  proposal: ImprovementProposal,
  policy: ImprovementPolicy,
  appliedTodayCount: number,
  lastAppliedAt: Date | null,
  evaluatedAt: Date = AutoApplyEvaluationMoment.now().evaluatedAt(),
): boolean => {
  return autoApplyEligibility(
    proposal,
    policy,
    appliedTodayCount,
    lastAppliedAt,
    evaluatedAt,
  ).eligible();
};
