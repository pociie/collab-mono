import type { AdjustmentRequest } from '../workflow/adjustment-request.js';
import type { GoalAchievementStatus, GoalWorkflowExecution } from '../workflow/workflow-execution.js';
import type { WorkflowOutput } from '../workflow/workflow-output.js';

export type { GoalAchievementStatus };

export type GoalWorkspaceSeed = {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  dod?: string;
  owner?: string;
  order: number;
};

export type GoalOutput = WorkflowOutput & {
  workflowId?: string;
  stepId?: string;
};

export type GoalWorkspaceSummary = {
  primaryAgent?: string;           // 주 에이전트 ID (AgentDefinition.id 참조)
  workflowStepCount: number;
  completedStepCount: number;
  outputCount: number;
  pendingAdjustmentCount: number;
  blockingAdjustmentCount: number;
};

export type GoalWorkspace = {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  dod?: string;
  owner?: string;
  order: number;
  status: GoalAchievementStatus;
  progress: number;                      // 0–100 (completedStep / totalStep)
  executionHistory?: GoalWorkflowExecution; // 실행 이력 재현 협력의 결과
  outputs: GoalOutput[];                 // step 전체 산출물을 평탄화한 목록
  pendingDecisions: AdjustmentRequest[]; // 미해결 조정 요청 파악 협력의 결과
  summary: GoalWorkspaceSummary;
};

export type MissionGoalsWorkspace = {
  missionId: string;
  goals: GoalWorkspace[];
  goalsById: Record<string, GoalWorkspace>;
};
