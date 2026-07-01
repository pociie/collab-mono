import type { ConsensusReport } from '../../../domain/confidence/index.js';

export interface ConsensusAgentOutput {
  readonly agentId: string;
  readonly label?: string;
  readonly content: string;
  readonly risks?: readonly string[];
  readonly requiresApproval?: boolean;
}

export interface ConsensusSourceRunOutput {
  readonly kind: string;
  readonly summary: string;
  readonly content?: string;
  readonly data?: unknown;
}

export interface ConsensusSourceRun {
  readonly id: string;
  readonly label?: string;
  readonly output?: ConsensusSourceRunOutput;
}

export interface ProjectAgentConsensusOutputsInput {
  readonly runs: readonly ConsensusSourceRun[];
}

export interface ProjectAgentConsensusOutputs {
  conduct(input: ProjectAgentConsensusOutputsInput): ConsensusAgentOutput[];
}

export interface ValidateAgentConsensusInput {
  readonly requestRef: string;
  readonly outputs: readonly ConsensusAgentOutput[];
  readonly quorumSize?: number;
  readonly minAgreementScore?: number;
  readonly riskyAction?: boolean;
}

export interface ValidateAgentConsensus {
  conduct(input: ValidateAgentConsensusInput): ConsensusReport;
}
