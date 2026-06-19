export type WorkflowDeclarationImproved = {
  kind: 'WorkflowDeclarationImproved';
  declarationId: string;
  /** engine workflow ID. 제공 시 journal scoping에 사용 */
  workflowId?: string;
  /** goal 캐시 무효화에 사용. WorkflowDeclaration.goalId에서 채워진다 */
  goalId?: string;
  changeDescription: string;
  appliedAt: Date;
};
