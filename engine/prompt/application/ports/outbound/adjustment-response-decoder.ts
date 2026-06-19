import type { AdjustmentProposal } from '../../../domain/adjustment-proposal.js';
import type { AdjustmentProposalDiagnostic } from '../../../domain/adjustment-proposal-policy.js';

export type DecodedAdjustmentProposal = {
  proposal?: AdjustmentProposal;
  rawResponse: string;
  diagnostics: AdjustmentProposalDiagnostic[];
};

export interface AdjustmentResponseDecoder {
  decode(output: unknown): DecodedAdjustmentProposal;
}
