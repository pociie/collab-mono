import {
  isRuntimeDisclosureLevel,
  runtimeDisclosureLevelPermits,
  runtimeDisclosureLevelRank,
  type RuntimeCapabilityIndex,
  type RuntimeDisclosureLevel,
} from './runtime-capability-index.js';

export type RuntimeDisclosureRequestedLevel = Extract<
  RuntimeDisclosureLevel,
  'descriptor' | 'body'
>;

export type RuntimeDisclosureCandidateConfidence = 'low' | 'medium' | 'high';

export interface RuntimeDisclosureCandidate {
  readonly candidateId: string;
  readonly capabilityId: string;
  readonly requestedLevel: RuntimeDisclosureRequestedLevel;
  readonly confidence: RuntimeDisclosureCandidateConfidence;
  readonly reasonSummary: string;
  readonly evidenceRefs: readonly string[];
}

export interface RuntimeDisclosureRecommendationSnapshot {
  readonly candidates: readonly RuntimeDisclosureCandidate[];
  readonly selector: 'model' | 'deterministic_fallback';
  readonly authorityEffect: 'none';
}

export interface RuntimeDisclosureBudgetSnapshot {
  readonly maxRounds: number;
  readonly maxCandidates: number;
  readonly maxAdmittedItems: number;
  readonly maxBodyItems: number;
  readonly maxEstimatedTokens: number;
}

export interface RuntimeDisclosureUsageSnapshot {
  readonly roundsUsed: number;
  readonly candidatesConsidered: number;
  readonly admittedItemCount: number;
  readonly bodyItemCount: number;
  readonly estimatedTokens: number;
}

export interface RuntimeDisclosedCapabilitySnapshot {
  readonly capabilityId: string;
  readonly level: RuntimeDisclosureRequestedLevel;
}

export type RuntimeDisclosureRejectionReason =
  | 'invalid_candidate'
  | 'duplicate_candidate'
  | 'already_disclosed'
  | 'unknown_capability'
  | 'unsupported_disclosure_level'
  | 'round_budget_exhausted'
  | 'candidate_budget_exhausted'
  | 'admitted_item_budget_exhausted'
  | 'body_item_budget_exhausted'
  | 'token_budget_exhausted';

export interface RuntimeDisclosureAdmittedDecisionSnapshot {
  readonly decision: 'admitted';
  readonly candidateId: string;
  readonly capabilityId: string;
  readonly level: RuntimeDisclosureRequestedLevel;
  readonly sourceRef: string;
  readonly sourceDigest: string;
  readonly estimatedTokens: number;
  readonly authorityEffect: 'none';
}

export interface RuntimeDisclosureRejectedDecisionSnapshot {
  readonly decision: 'rejected';
  readonly candidateId: string;
  readonly capabilityId: string;
  readonly requestedLevel: string;
  readonly reason: RuntimeDisclosureRejectionReason;
  readonly authorityEffect: 'none';
}

export type RuntimeDisclosureDecisionSnapshot =
  | RuntimeDisclosureAdmittedDecisionSnapshot
  | RuntimeDisclosureRejectedDecisionSnapshot;

export interface RuntimeDisclosureAdmissionSnapshot {
  readonly decisions: readonly RuntimeDisclosureDecisionSnapshot[];
  readonly usage: RuntimeDisclosureUsageSnapshot;
  readonly authorityEffect: 'none';
}

export interface RuntimeDisclosureAdmissionInput {
  readonly index: RuntimeCapabilityIndex;
  readonly budget: RuntimeDisclosureBudgetSnapshot;
  readonly candidates: readonly RuntimeDisclosureCandidate[];
  readonly currentUsage?: Partial<RuntimeDisclosureUsageSnapshot>;
  readonly previouslyDisclosed?: readonly RuntimeDisclosedCapabilitySnapshot[];
}

export class RuntimeDisclosureAdmission {
  private constructor(private readonly value: RuntimeDisclosureAdmissionSnapshot) {}

  static from(input: RuntimeDisclosureAdmissionSnapshot): RuntimeDisclosureAdmission {
    return new RuntimeDisclosureAdmission(cloneAdmissionSnapshot(input));
  }

  admitted(): readonly RuntimeDisclosureAdmittedDecisionSnapshot[] {
    return this.value.decisions
      .filter(
        (decision): decision is RuntimeDisclosureAdmittedDecisionSnapshot =>
          decision.decision === 'admitted',
      )
      .map(cloneDecision);
  }

  rejected(): readonly RuntimeDisclosureRejectedDecisionSnapshot[] {
    return this.value.decisions
      .filter(
        (decision): decision is RuntimeDisclosureRejectedDecisionSnapshot =>
          decision.decision === 'rejected',
      )
      .map(cloneDecision);
  }

  snapshot(): RuntimeDisclosureAdmissionSnapshot {
    return cloneAdmissionSnapshot(this.value);
  }
}

export class RuntimeDisclosureAdmissionPolicy {
  admit(input: RuntimeDisclosureAdmissionInput): RuntimeDisclosureAdmission {
    const budget = budgetSnapshotFrom(input.budget);
    const usage = usageSnapshotFrom(input.currentUsage);
    const previouslyDisclosed = disclosedLevelByCapability(input.previouslyDisclosed ?? []);
    const seenCandidateIds = new Set<string>();
    const seenCapabilityIds = new Set<string>();
    const decisions: RuntimeDisclosureDecisionSnapshot[] = [];

    if (usage.roundsUsed >= budget.maxRounds) {
      for (const candidate of input.candidates) {
        decisions.push(rejectedDecision(candidate, 'round_budget_exhausted'));
      }
      return RuntimeDisclosureAdmission.from({ decisions, usage, authorityEffect: 'none' });
    }

    usage.roundsUsed += 1;

    for (const candidate of input.candidates) {
      const candidateId = candidate.candidateId?.trim?.() ?? '';
      const capabilityId = candidate.capabilityId?.trim?.() ?? '';
      const requestedLevel = candidate.requestedLevel as unknown;

      if (!candidateId || !capabilityId || !isRequestedLevel(requestedLevel)) {
        decisions.push(rejectedDecision(candidate, 'invalid_candidate'));
        continue;
      }

      if (seenCandidateIds.has(candidateId) || seenCapabilityIds.has(capabilityId)) {
        decisions.push(rejectedDecision(candidate, 'duplicate_candidate'));
        continue;
      }
      seenCandidateIds.add(candidateId);
      seenCapabilityIds.add(capabilityId);

      const disclosedLevel = previouslyDisclosed.get(capabilityId);
      if (
        disclosedLevel &&
        runtimeDisclosureLevelRank(requestedLevel) <= runtimeDisclosureLevelRank(disclosedLevel)
      ) {
        decisions.push(rejectedDecision(candidate, 'already_disclosed'));
        continue;
      }

      const descriptor = input.index.descriptor(capabilityId);
      if (!descriptor) {
        decisions.push(rejectedDecision(candidate, 'unknown_capability'));
        continue;
      }

      if (!runtimeDisclosureLevelPermits(descriptor.maxDisclosureLevel, requestedLevel)) {
        decisions.push(rejectedDecision(candidate, 'unsupported_disclosure_level'));
        continue;
      }

      if (usage.candidatesConsidered >= budget.maxCandidates) {
        decisions.push(rejectedDecision(candidate, 'candidate_budget_exhausted'));
        continue;
      }
      usage.candidatesConsidered += 1;

      if (usage.admittedItemCount >= budget.maxAdmittedItems) {
        decisions.push(rejectedDecision(candidate, 'admitted_item_budget_exhausted'));
        continue;
      }

      const estimatedTokens = requestedLevel === 'body' ? descriptor.estimatedBodyTokens : 0;
      if (requestedLevel === 'body' && usage.bodyItemCount >= budget.maxBodyItems) {
        decisions.push(rejectedDecision(candidate, 'body_item_budget_exhausted'));
        continue;
      }
      if (usage.estimatedTokens + estimatedTokens > budget.maxEstimatedTokens) {
        decisions.push(rejectedDecision(candidate, 'token_budget_exhausted'));
        continue;
      }

      usage.admittedItemCount += 1;
      if (requestedLevel === 'body') usage.bodyItemCount += 1;
      usage.estimatedTokens += estimatedTokens;
      decisions.push({
        decision: 'admitted',
        candidateId,
        capabilityId,
        level: requestedLevel,
        sourceRef: descriptor.sourceRef,
        sourceDigest: descriptor.sourceDigest,
        estimatedTokens,
        authorityEffect: 'none',
      });
    }

    return RuntimeDisclosureAdmission.from({ decisions, usage, authorityEffect: 'none' });
  }
}

function isRequestedLevel(value: unknown): value is RuntimeDisclosureRequestedLevel {
  return isRuntimeDisclosureLevel(value) && value !== 'inventory';
}

function rejectedDecision(
  candidate: RuntimeDisclosureCandidate,
  reason: RuntimeDisclosureRejectionReason,
): RuntimeDisclosureRejectedDecisionSnapshot {
  return {
    decision: 'rejected',
    candidateId: typeof candidate.candidateId === 'string' ? candidate.candidateId.trim() : '',
    capabilityId: typeof candidate.capabilityId === 'string' ? candidate.capabilityId.trim() : '',
    requestedLevel: typeof candidate.requestedLevel === 'string' ? candidate.requestedLevel : '',
    reason,
    authorityEffect: 'none',
  };
}

function disclosedLevelByCapability(
  disclosures: readonly RuntimeDisclosedCapabilitySnapshot[],
): ReadonlyMap<string, RuntimeDisclosureRequestedLevel> {
  const result = new Map<string, RuntimeDisclosureRequestedLevel>();
  for (const disclosure of disclosures) {
    const capabilityId = disclosure.capabilityId.trim();
    if (!capabilityId || !isRequestedLevel(disclosure.level)) continue;
    const current = result.get(capabilityId);
    if (
      !current ||
      runtimeDisclosureLevelRank(disclosure.level) > runtimeDisclosureLevelRank(current)
    ) {
      result.set(capabilityId, disclosure.level);
    }
  }
  return result;
}

function budgetSnapshotFrom(
  input: RuntimeDisclosureBudgetSnapshot,
): RuntimeDisclosureBudgetSnapshot {
  return {
    maxRounds: positiveSafeInteger(input.maxRounds, 'max rounds'),
    maxCandidates: nonNegativeSafeInteger(input.maxCandidates, 'max candidates'),
    maxAdmittedItems: nonNegativeSafeInteger(input.maxAdmittedItems, 'max admitted items'),
    maxBodyItems: nonNegativeSafeInteger(input.maxBodyItems, 'max body items'),
    maxEstimatedTokens: nonNegativeSafeInteger(input.maxEstimatedTokens, 'max estimated tokens'),
  };
}

function usageSnapshotFrom(
  input: Partial<RuntimeDisclosureUsageSnapshot> | undefined,
): MutableRuntimeDisclosureUsage {
  return {
    roundsUsed: nonNegativeSafeInteger(input?.roundsUsed ?? 0, 'rounds used'),
    candidatesConsidered: nonNegativeSafeInteger(
      input?.candidatesConsidered ?? 0,
      'candidates considered',
    ),
    admittedItemCount: nonNegativeSafeInteger(input?.admittedItemCount ?? 0, 'admitted item count'),
    bodyItemCount: nonNegativeSafeInteger(input?.bodyItemCount ?? 0, 'body item count'),
    estimatedTokens: nonNegativeSafeInteger(input?.estimatedTokens ?? 0, 'estimated tokens'),
  };
}

interface MutableRuntimeDisclosureUsage {
  roundsUsed: number;
  candidatesConsidered: number;
  admittedItemCount: number;
  bodyItemCount: number;
  estimatedTokens: number;
}

function cloneAdmissionSnapshot(
  input: RuntimeDisclosureAdmissionSnapshot,
): RuntimeDisclosureAdmissionSnapshot {
  return {
    decisions: input.decisions.map(cloneDecision),
    usage: { ...input.usage },
    authorityEffect: 'none',
  };
}

function cloneDecision<T extends RuntimeDisclosureDecisionSnapshot>(decision: T): T {
  return { ...decision };
}

function positiveSafeInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive safe integer`);
  }
  return value;
}

function nonNegativeSafeInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative safe integer`);
  }
  return value;
}
