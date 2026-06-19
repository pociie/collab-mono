import type { ImprovementProposal } from '../../../domain/index.js';

export type ImprovementProposalOutcome = { proposals: ImprovementProposal[] };

export interface ProposeImprovement {
  conduct(input: { declarationId: string }): ImprovementProposalOutcome;
}
