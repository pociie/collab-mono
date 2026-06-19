import type { WorkflowOutput } from './workflow-output.js';
import type { AdjustmentRequest } from './adjustment-request.js';

// 달성 상태 판정 협력이 도출하는 판정 이벤트와 1:1 대응
export type GoalAchievementStatus =
  | 'planned'          // goalPlanned: 에이전트 미배정
  | 'executing'        // goalExecuting: 에이전트 실행 중
  | 'decision_pending' // goalDecisionPending: 사람 결정 대기로 실행 멈춤
  | 'fulfilled'        // goalFulfilled: DoD 달성
  | 'rejected';        // goalRejected: 에이전트 실행 거부됨

export type PromptTemplateSummary = {
  id: string;
  title: string;
  agent: string;
  category: string;
  purpose: string;
};

export type WorkflowStep = {
  id: string;
  agent: string;                     // AgentDefinition.id 참조 (ID만)
  status: GoalAchievementStatus;
  promptTemplate?: PromptTemplateSummary; // promptTemplateApplied 이벤트 증거
  outputs: WorkflowOutput[];              // outputDelivered 이벤트 증거
  pendingDecisions: AdjustmentRequest[];  // 이 step에 속한 조정 요청
};

// 실행 이력 재현 협력이 engine AST에서 역방향으로 재현한 에이전트 실행 기록
export type GoalWorkflowExecution = {
  id: string;
  goalId: string;
  missionId: string;
  status: GoalAchievementStatus;
  primaryAgent: string;              // agentAssignedToGoal 이벤트 증거 (ID만)
  steps: WorkflowStep[];
  pendingDecisions: AdjustmentRequest[]; // 워크플로우 수준 조정 요청 전체
};
