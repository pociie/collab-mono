import type { ConsensusReport } from '../../../domain/confidence/consensus-report.js';

export interface ConsensusAgentOutput {
  readonly agentId: string;
  readonly label?: string;
  readonly content: string;
  readonly risks?: readonly string[];
  readonly requiresApproval?: boolean;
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
