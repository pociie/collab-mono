import type { SourcePatchCandidate } from './sourceCandidateModel';

export type StructuralProposalReviewDecision =
  | 'source-structure-mapping-required'
  | 'coordinator-approval-required';

export type StructuralProposalReviewEntry = {
  candidateId: string;
  nodeId: string;
  targetSelector: string;
  targetFile?: string;
  operationKind: SourcePatchCandidate['operationKind'];
  property?: string;
  value?: string;
  guardrailLevel: 'structural-review';
  sourceRisk: 'high';
  status: 'blocked';
  requiredDecision: StructuralProposalReviewDecision;
  recommendedNextPacket: 'source-structure-review';
  sourceOperations: [];
  reason: string;
};

export type StructuralProposalReview = {
  schemaVersion: 'design-editor/structural-proposal-review/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceApplyAllowed: false;
  writesSource: false;
  proposals: StructuralProposalReviewEntry[];
  summary: {
    proposalCount: number;
    blockedCount: number;
    sourceOperationCount: 0;
  };
  assertions: {
    allProposalsAreStructuralReview: boolean;
    allProposalsRemainBlocked: boolean;
    noSourceOperationsExposed: boolean;
    sourceApplyRemainsApprovalGated: true;
  };
  notes: string[];
};

export function structuralProposalReviewFromCandidates(
  candidates: SourcePatchCandidate[],
  options: { runId: string; generatedAt: string; id?: string },
): StructuralProposalReview {
  const proposals = candidates
    .filter(candidate => candidate.guardrailLevel === 'structural-review')
    .map(candidate => structuralProposalEntryFromCandidate(candidate));

  return {
    schemaVersion: 'design-editor/structural-proposal-review/v1',
    id: options.id ?? `structural-proposal-review-${options.runId}`,
    runId: options.runId,
    generatedAt: options.generatedAt,
    sourceApplyAllowed: false,
    writesSource: false,
    proposals,
    summary: {
      proposalCount: proposals.length,
      blockedCount: proposals.filter(proposal => proposal.status === 'blocked').length,
      sourceOperationCount: 0,
    },
    assertions: {
      allProposalsAreStructuralReview: proposals.every(
        proposal => proposal.guardrailLevel === 'structural-review',
      ),
      allProposalsRemainBlocked: proposals.every(proposal => proposal.status === 'blocked'),
      noSourceOperationsExposed: proposals.every(
        proposal => proposal.sourceOperations.length === 0,
      ),
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [
      'Structural proposals are review artifacts, not source patch operations.',
      'A future source-structure packet must map the proposal to concrete React/source operations before source apply can be considered.',
    ],
  };
}

function structuralProposalEntryFromCandidate(
  candidate: SourcePatchCandidate,
): StructuralProposalReviewEntry {
  return {
    candidateId: candidate.id,
    nodeId: candidate.nodeId,
    targetSelector: candidate.targetSelector,
    targetFile: candidate.targetFile,
    operationKind: candidate.operationKind,
    property: candidate.property,
    value: candidate.value,
    guardrailLevel: 'structural-review',
    sourceRisk: 'high',
    status: 'blocked',
    requiredDecision: candidate.guardrailChecks.includes('source-mapping-required')
      ? 'source-structure-mapping-required'
      : 'coordinator-approval-required',
    recommendedNextPacket: 'source-structure-review',
    sourceOperations: [],
    reason: candidate.reason,
  };
}
