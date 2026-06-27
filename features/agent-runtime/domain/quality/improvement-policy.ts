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
  proposal.signalIds.some(id => SAFETY_METRIC_IDS.has(id));

export const autoApplyEligible = (
  proposal: ImprovementProposal,
  policy: ImprovementPolicy,
  appliedTodayCount: number,
  lastAppliedAt: Date | null,
): boolean => {
  if (isSafetyGateProposal(proposal)) return false;
  if (proposal.confidence < policy.autoApplyThreshold) return false;
  if (appliedTodayCount >= policy.maxAutoApplyPerDay) return false;
  if (lastAppliedAt !== null) {
    const hoursSince = (Date.now() - lastAppliedAt.getTime()) / (1000 * 60 * 60);
    if (hoursSince < policy.coolingPeriodHours) return false;
  }
  return true;
};
