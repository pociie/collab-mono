export type RollbackOutcome = { rolledBack: boolean };

export interface RollbackImprovement {
  conduct(input: { appliedImprovementId: string }): RollbackOutcome;
}
