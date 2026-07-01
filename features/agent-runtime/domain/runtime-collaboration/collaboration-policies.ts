import type {
  WorkflowComposition,
} from './workflow-composition.js';

export interface CoverageCandidateScore {
  readonly agentId: string;
  readonly score: number;
}

export interface RegisteredAgentSelectionDecisionSnapshot {
  readonly threshold: number;
  readonly candidateCount: number;
  readonly selectedAgentId?: string;
  readonly selectedScore?: number;
  readonly rejectionReason?: string;
}

export class RegisteredAgentSelectionDecision<TCandidate extends CoverageCandidateScore> {
  private constructor(
    private readonly value: RegisteredAgentSelectionDecisionSnapshot,
    private readonly candidate: TCandidate | undefined,
  ) {}

  static from<TCandidate extends CoverageCandidateScore>(input: {
    readonly candidates: readonly TCandidate[];
    readonly threshold: number;
  }): RegisteredAgentSelectionDecision<TCandidate> {
    const selected = input.candidates.find(candidate => candidate.score >= input.threshold);
    return new RegisteredAgentSelectionDecision(
      selected
        ? {
            threshold: input.threshold,
            candidateCount: input.candidates.length,
            selectedAgentId: selected.agentId,
            selectedScore: selected.score,
          }
        : {
        threshold: input.threshold,
        candidateCount: input.candidates.length,
            rejectionReason: `registered agent coverage가 기준 ${input.threshold.toFixed(2)}에 도달하지 못했습니다.`,
          },
      selected ? cloneCandidate(selected) : undefined,
    );
  }

  selected(): boolean {
    return this.candidate !== undefined;
  }

  selectedAgentId(): string | undefined {
    return this.value.selectedAgentId;
  }

  selectedCandidate(): TCandidate | undefined {
    return this.candidate ? cloneCandidate(this.candidate) : undefined;
  }

  rejectionReason(): string | undefined {
    return this.value.rejectionReason;
  }

  snapshot(): RegisteredAgentSelectionDecisionSnapshot {
    return { ...this.value };
  }
}

export interface PrimaryAgentCoverageDecisionSnapshot {
  readonly coverageRatio: number;
  readonly threshold: number;
  readonly coversNeed: boolean;
  readonly rejectionReason?: string;
}

export class PrimaryAgentCoverageDecision {
  private constructor(private readonly value: PrimaryAgentCoverageDecisionSnapshot) {}

  static from(input: {
    readonly coverageRatio: number;
    readonly threshold: number;
  }): PrimaryAgentCoverageDecision {
    const coversNeed = input.coverageRatio >= input.threshold;
    return new PrimaryAgentCoverageDecision({
      coverageRatio: input.coverageRatio,
      threshold: input.threshold,
      coversNeed,
      rejectionReason: coversNeed
        ? undefined
        : `primary agent coverage ${input.coverageRatio.toFixed(2)}가 기준 ${input.threshold.toFixed(2)}에 부족합니다.`,
    });
  }

  coversNeed(): boolean {
    return this.value.coversNeed;
  }

  rejectionReason(): string | undefined {
    return this.value.rejectionReason;
  }

  snapshot(): PrimaryAgentCoverageDecisionSnapshot {
    return { ...this.value };
  }
}

export interface CompanionSpawnBudgetDecisionSnapshot {
  readonly currentStepCount: number;
  readonly companionCount: number;
  readonly maxCompanionNodes: number;
  readonly canAddCompanion: boolean;
  readonly rejectionReason?: string;
}

export class CompanionSpawnBudgetDecision {
  private constructor(private readonly value: CompanionSpawnBudgetDecisionSnapshot) {}

  static from(input: {
    readonly composition: WorkflowComposition;
    readonly limit: number;
    readonly maxCompanionNodes: number;
  }): CompanionSpawnBudgetDecision {
    const currentStepCount = input.composition.stepCount();
    const companionCount = currentStepCount - (input.composition.hasPrimaryStep() ? 1 : 0);
    const canAddCompanion = companionCount < input.maxCompanionNodes;
    return new CompanionSpawnBudgetDecision({
      currentStepCount,
      companionCount,
      maxCompanionNodes: input.maxCompanionNodes,
      canAddCompanion,
      rejectionReason: canAddCompanion
        ? undefined
        : `spawn budget ${input.limit}을 초과합니다.`,
    });
  }

  canAddCompanion(): boolean {
    return this.value.canAddCompanion;
  }

  rejectionReason(): string | undefined {
    return this.value.rejectionReason;
  }

  snapshot(): CompanionSpawnBudgetDecisionSnapshot {
    return { ...this.value };
  }
}

export class PrimaryCoveragePolicy {
  decisionFor(input: {
    readonly coverageRatio: number;
    readonly threshold: number;
  }): PrimaryAgentCoverageDecision {
    return PrimaryAgentCoverageDecision.from(input);
  }

  covers(input: {
    readonly coverageRatio: number;
    readonly threshold: number;
  }): boolean {
    return this.decisionFor(input).coversNeed();
  }
}

export class SpawnBudgetPolicy {
  decisionFor(input: {
    readonly composition: WorkflowComposition;
    readonly limit: number;
    readonly maxCompanionNodes: number;
  }): CompanionSpawnBudgetDecision {
    return CompanionSpawnBudgetDecision.from(input);
  }

  canAddCompanion(input: {
    readonly currentStepCount: number;
    readonly hasPrimaryStep: boolean;
    readonly maxCompanionNodes: number;
  }): boolean {
    const companionCount = input.currentStepCount - (input.hasPrimaryStep ? 1 : 0);
    return companionCount < input.maxCompanionNodes;
  }

  rejectionReason(input: {
    readonly limit: number;
  }): string {
    return `spawn budget ${input.limit}을 초과합니다.`;
  }
}

export class RegisteredCoveragePolicy {
  decisionFor<TCandidate extends CoverageCandidateScore>(input: {
    readonly candidates: readonly TCandidate[];
    readonly threshold: number;
  }): RegisteredAgentSelectionDecision<TCandidate> {
    return RegisteredAgentSelectionDecision.from(input);
  }

  bestCandidate<TCandidate extends CoverageCandidateScore>(input: {
    readonly candidates: readonly TCandidate[];
    readonly threshold: number;
  }): TCandidate | undefined {
    return this.decisionFor(input).selectedCandidate();
  }
}

const cloneCandidate = <TCandidate extends CoverageCandidateScore>(candidate: TCandidate): TCandidate =>
  cloneValue(candidate) as TCandidate;

const cloneValue = (value: unknown): unknown => {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneValue(item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneValue(item)]),
    );
  }
  return value;
};
