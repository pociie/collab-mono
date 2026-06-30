export type GoalFulfilled = {
  kind: 'GoalFulfilled';
  goalId: string;
  missionId: string;
  workflowId?: string;  // 저널 flush 시 workflowId 스코핑에 사용
  fulfilledAt: Date;
};
