import type { HarnessMetricId } from '../preset/harness-metric-config.js';
import type { QualityGate } from './quality-gate.js';
import type { QualitySignal } from './quality-signal.js';

export type ImprovementTarget =
  | {
      kind: 'workflow_spec';
      declarationId: string;
      field: 'trigger' | 'context' | 'autoRoute';
      current: string;
      suggested: string;
      rationale: string;
    }
  | {
      kind: 'execution_policy';
      declarationId: string;
      field: 'maxCoordination' | 'maxSessionWait';
      current: string;
      suggested: string;
      rationale: string;
    }
  | {
      kind: 'agent_instruction';
      agentId: string;
      appendix: string;
      rationale: string;
    }
  | {
      kind: 'quality_gate';
      agentId: string;
      gate: QualityGate;
      rationale: string;
    }
  | {
      kind: 'route_governance_policy';
      ownerModule: 'conversation' | 'chat-gateway' | 'agent-runtime';
      current: string;
      suggested: string;
      evidenceRefs: readonly string[];
      requiredQuestion: string;
      rollbackNote: string;
      validationCommand: string;
      rationale: string;
    }
  | {
      kind: 'validation_depth';
      ownerModule: 'conversation' | 'chat-gateway' | 'agent-runtime';
      current: string;
      suggested: string;
      evidenceRefs: readonly string[];
      requiredQuestion: string;
      rollbackNote: string;
      validationCommand: string;
      rationale: string;
    }
  | {
      kind: 'loop_skill_package';
      ownerModule: 'agent-runtime';
      skillPackageRef: string;
      evidenceRefs: readonly string[];
      requiredQuestion: string;
      rollbackNote: string;
      validationCommand: string;
      rationale: string;
    }
  | {
      kind: 'observation_schema';
      ownerModule: 'chat-gateway' | 'agent-runtime';
      field: string;
      evidenceRefs: readonly string[];
      requiredQuestion: string;
      rollbackNote: string;
      validationCommand: string;
      rationale: string;
    };

export type ImprovementProposalStatus = 'pending' | 'accepted' | 'rejected';

export type ImprovementProposal = {
  id: string;
  signalIds: HarnessMetricId[];
  target: ImprovementTarget;
  confidence: number;
  status: ImprovementProposalStatus;
};

export interface ProposalProfileSnapshot {
  readonly id: string;
  readonly signalIds: readonly HarnessMetricId[];
  readonly signalCount: number;
  readonly target: ImprovementTarget;
  readonly targetKind: ImprovementTarget['kind'];
  readonly confidence: number;
  readonly status: ImprovementProposalStatus;
}

export class ImprovementAlreadySettledError extends Error {
  constructor() { super('ImprovementAlreadySettledError'); }
}

export interface ProposalSettlementSnapshot {
  readonly status: ImprovementProposalStatus;
  readonly canSettle: boolean;
  readonly canApply: boolean;
  readonly reasons: readonly string[];
}

export class ProposalSettlement {
  private constructor(
    private readonly statusValue: ImprovementProposalStatus,
    private readonly reasonsValue: readonly string[],
  ) {}

  static from(status: ImprovementProposalStatus): ProposalSettlement {
    const reasons = status === 'pending'
      ? []
      : ['Improvement proposal is already settled.'];
    return new ProposalSettlement(status, reasons);
  }

  status(): ImprovementProposalStatus {
    return this.statusValue;
  }

  canSettle(): boolean {
    return this.statusValue === 'pending';
  }

  canApply(): boolean {
    return this.statusValue === 'accepted';
  }

  reasons(): readonly string[] {
    return [...this.reasonsValue];
  }

  snapshot(): ProposalSettlementSnapshot {
    return {
      status: this.statusValue,
      canSettle: this.canSettle(),
      canApply: this.canApply(),
      reasons: this.reasons(),
    };
  }
}

export class ProposalProfile {
  private constructor(private readonly value: ProposalProfileSnapshot) {}

  static from(snapshot: ImprovementProposal): ProposalProfile {
    const target = cloneImprovementTarget(snapshot.target);
    return new ProposalProfile({
      id: snapshot.id,
      signalIds: [...snapshot.signalIds],
      signalCount: snapshot.signalIds.length,
      target,
      targetKind: target.kind,
      confidence: snapshot.confidence,
      status: snapshot.status,
    });
  }

  id(): string {
    return this.value.id;
  }

  signalIds(): readonly HarnessMetricId[] {
    return [...this.value.signalIds];
  }

  signalCount(): number {
    return this.value.signalCount;
  }

  target(): ImprovementTarget {
    return cloneImprovementTarget(this.value.target);
  }

  targetKind(): ImprovementTarget['kind'] {
    return this.value.targetKind;
  }

  confidence(): number {
    return this.value.confidence;
  }

  status(): ImprovementProposalStatus {
    return this.value.status;
  }

  snapshot(): ProposalProfileSnapshot {
    return {
      id: this.value.id,
      signalIds: this.signalIds(),
      signalCount: this.value.signalCount,
      target: this.target(),
      targetKind: this.value.targetKind,
      confidence: this.value.confidence,
      status: this.value.status,
    };
  }
}

export interface ProposalCreateInput {
  readonly id: string;
  readonly signals: readonly QualitySignal[];
  readonly target: ImprovementTarget;
  readonly confidence: number;
}

export class Proposal {
  private constructor(
    private readonly idValue: string,
    private readonly signalIdsValue: readonly HarnessMetricId[],
    private readonly targetValue: ImprovementTarget,
    private readonly confidenceValue: number,
    private statusValue: ImprovementProposalStatus,
  ) {}

  static propose(input: ProposalCreateInput): Proposal {
    return new Proposal(
      input.id,
      input.signals.map(signal => signal.metricId),
      cloneImprovementTarget(input.target),
      input.confidence,
      'pending',
    );
  }

  static rehydrate(snapshot: ImprovementProposal): Proposal {
    return new Proposal(
      snapshot.id,
      [...snapshot.signalIds],
      cloneImprovementTarget(snapshot.target),
      snapshot.confidence,
      snapshot.status,
    );
  }

  id(): string {
    return this.profile().id();
  }

  settlement(): ProposalSettlement {
    return ProposalSettlement.from(this.statusValue);
  }

  profile(): ProposalProfile {
    return ProposalProfile.from({
      id: this.idValue,
      signalIds: [...this.signalIdsValue],
      target: cloneImprovementTarget(this.targetValue),
      confidence: this.confidenceValue,
      status: this.statusValue,
    });
  }

  accept(): void {
    this.ensureProposalCanSettle();
    this.statusValue = 'accepted';
  }

  reject(): void {
    this.ensureProposalCanSettle();
    this.statusValue = 'rejected';
  }

  markApplied(): void {
    if (!this.settlement().canSettle()) return;
    this.statusValue = 'accepted';
  }

  markRolledBack(): void {
    this.statusValue = 'rejected';
  }

  snapshot(): ImprovementProposal {
    const profile = this.profileSnapshot();
    return {
      id: profile.id,
      signalIds: [...profile.signalIds],
      target: cloneImprovementTarget(profile.target),
      confidence: profile.confidence,
      status: profile.status,
    };
  }

  private profileSnapshot(): ProposalProfileSnapshot {
    return {
      id: this.idValue,
      signalIds: [...this.signalIdsValue],
      signalCount: this.signalIdsValue.length,
      target: cloneImprovementTarget(this.targetValue),
      targetKind: this.targetValue.kind,
      confidence: this.confidenceValue,
      status: this.statusValue,
    };
  }

  private ensureProposalCanSettle(): void {
    if (!this.settlement().canSettle()) {
      throw new ImprovementAlreadySettledError();
    }
  }
}

export const improvementProposed = (
  id: string,
  signals: QualitySignal[],
  target: ImprovementTarget,
  confidence: number,
): ImprovementProposal => Proposal.propose({
  id,
  signals,
  target,
  confidence,
}).snapshot();

export const improvementAccepted = (proposal: ImprovementProposal): ImprovementProposal => {
  const root = Proposal.rehydrate(proposal);
  root.accept();
  return root.snapshot();
};

export const improvementRejected = (proposal: ImprovementProposal): ImprovementProposal => {
  const root = Proposal.rehydrate(proposal);
  root.reject();
  return root.snapshot();
};

export const improvementRolledBack = (proposal: ImprovementProposal): ImprovementProposal => {
  const root = Proposal.rehydrate(proposal);
  root.markRolledBack();
  return root.snapshot();
};

const cloneImprovementTarget = (target: ImprovementTarget): ImprovementTarget => {
  if (target.kind === 'quality_gate') {
    return {
      ...target,
      gate: {
        ...target.gate,
        config: cloneRecord(target.gate.config),
      },
    };
  }
  if (
    target.kind === 'route_governance_policy' ||
    target.kind === 'validation_depth' ||
    target.kind === 'loop_skill_package' ||
    target.kind === 'observation_schema'
  ) {
    return {
      ...target,
      evidenceRefs: [...target.evidenceRefs],
    };
  }
  return { ...target };
};

const cloneRecord = (record: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, cloneUnknown(value)]),
  );

const cloneUnknown = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return cloneRecord(value);
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
