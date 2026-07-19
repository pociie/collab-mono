export type ApplyImprovementOutcome = { appliedImprovementId: string };

export interface ApplyImprovement {
  conduct(input: { proposalId: string }): ApplyImprovementOutcome;
}
