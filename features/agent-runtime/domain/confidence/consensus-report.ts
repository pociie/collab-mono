export type ConsensusDecision =
  | 'proceed'
  | 'proceed_with_approval'
  | 'request_context'
  | 'stop';

export type ConsensusQuorumStatus = 'met' | 'not_met';

export interface ConsensusReport {
  readonly agreementScore: number;
  readonly quorumStatus: ConsensusQuorumStatus;
  readonly dissentCount: number;
  readonly unresolvedRisks: readonly string[];
  readonly decision: ConsensusDecision;
  readonly recommendations: readonly string[];
}

