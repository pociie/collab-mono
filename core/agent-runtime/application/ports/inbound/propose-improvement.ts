import type { ImprovementProposal } from '../../../domain/quality/index.js';

export type ImprovementProposalOutcome = { proposals: ImprovementProposal[] };

export interface ProposeImprovement {
  conduct(input: { declarationId: string }): ImprovementProposalOutcome;
}
