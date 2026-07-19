export type AutoApplyOutcome = {
  applied: string[];   // 자동 적용된 proposalId 목록
  skipped: string[];   // 정책 미충족으로 건너뛴 proposalId 목록
};

export interface AutoApplyImprovement {
  conduct(input: { declarationId: string }): Promise<AutoApplyOutcome>;
}
