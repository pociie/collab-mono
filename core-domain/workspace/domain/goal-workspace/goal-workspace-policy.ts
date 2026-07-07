import type { GoalAchievementStatus, GoalWorkflowExecution } from '../workflow/workflow-execution.js';
import type {
  GoalOutput,
  GoalWorkspace,
  GoalWorkspaceSeed,
  GoalWorkspaceSummary,
} from './goal-workspace.js';
import { isBlockingAdjustment, isPendingAdjustment } from '../workflow/adjustment-request.js';

// 판정 우선순위 (도메인 규칙):
//   goalRejected        ← workflowStepRejected 이벤트 증거 존재 시
//   goalDecisionPending ← adjustmentBlockingExecution 이벤트 증거 존재 시
//   goalFulfilled       ← workflowStepCompleted 이벤트가 전체 step에 존재 시
//   goalExecuting       ← workflowStepStarted 이벤트 증거 존재 시
//   goalPlanned         ← agentAssignedToGoal 이벤트 없음
export const resolveGoalStatus = (
  executionHistory: GoalWorkflowExecution | undefined,
): GoalAchievementStatus => {
  if (!executionHistory) return 'planned';
  if (executionHistory.steps.some((step) => step.status === 'rejected')) return 'rejected';
  if (executionHistory.pendingDecisions.some(isBlockingAdjustment)) return 'decision_pending';
  if (
    executionHistory.steps.length > 0
    && executionHistory.steps.every((step) => step.status === 'fulfilled')
  ) return 'fulfilled';
  if (executionHistory.steps.some((step) => step.status === 'executing')) return 'executing';
  if (executionHistory.status === 'decision_pending') return 'decision_pending';
  return executionHistory.status;
};

export const summarizeGoalWorkspace = (
  executionHistory: GoalWorkflowExecution | undefined,
  outputs: GoalOutput[],
): GoalWorkspaceSummary => {
  const decisions = executionHistory?.pendingDecisions ?? [];

  return {
    primaryAgent: executionHistory?.primaryAgent,
    workflowStepCount: executionHistory?.steps.length ?? 0,
    completedStepCount:
      executionHistory?.steps.filter((step) => step.status === 'fulfilled').length ?? 0,
    outputCount: outputs.length,
    pendingAdjustmentCount: decisions.filter(isPendingAdjustment).length,
    blockingAdjustmentCount: decisions.filter(isBlockingAdjustment).length,
  };
};

export const collectGoalOutputs = (
  executionHistory: GoalWorkflowExecution | undefined,
): GoalOutput[] =>
  executionHistory?.steps.flatMap((step) =>
    step.outputs.map((output) => ({
      ...output,
      workflowId: executionHistory.id,
      stepId: step.id,
    })),
  ) ?? [];

export const calculateGoalProgress = (
  summary: GoalWorkspaceSummary,
): number =>
  summary.workflowStepCount === 0
    ? 0
    : Math.round((summary.completedStepCount / summary.workflowStepCount) * 100);

export const assembleGoalWorkspace = (
  seed: GoalWorkspaceSeed,
  executionHistory: GoalWorkflowExecution | undefined,
): GoalWorkspace => {
  const outputs = collectGoalOutputs(executionHistory);
  const summary = summarizeGoalWorkspace(executionHistory, outputs);

  return {
    ...seed,
    status: resolveGoalStatus(executionHistory),
    progress: calculateGoalProgress(summary),
    executionHistory,
    outputs,
    pendingDecisions: executionHistory?.pendingDecisions ?? [],
    summary,
  };
};
