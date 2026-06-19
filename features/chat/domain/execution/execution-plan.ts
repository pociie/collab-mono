import type { ExecutionStatus, AgentKind } from './execution.js';

export type ExecutionStep = {
  id: string;
  label: string;
  agent: AgentKind;
  complexity: 1 | 2 | 3 | 4;
  status: ExecutionStatus;
  requiredApproval: boolean;
  dependsOn: string[];
};

export type PlanExecution = {
  kind: 'plan';
  id: string;
  channelId: string;
  exchangeId: string;
  title: string;
  description: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  progress: { concluded: number; total: number };
  approvedBy?: string;
  workflowRef?: string;
  riskNote?: string;
  conductedAt: Date;
};

export const createPlanExecution = (
  id: string,
  channelId: string,
  exchangeId: string,
  options?: { workflowRef?: string },
): PlanExecution => ({
  kind: 'plan',
  id,
  channelId,
  exchangeId,
  title: '',
  description: '',
  status: 'pending',
  steps: [],
  progress: { concluded: 0, total: 0 },
  workflowRef: options?.workflowRef,
  conductedAt: new Date(),
});

/** AI가 계획 초안을 제시함 — 불변식: pending 상태여야 함 */
export const planProposed = (
  execution: PlanExecution,
  draft: { title: string; description: string; steps: ExecutionStep[]; riskNote?: string },
): PlanExecution => {
  if (execution.status !== 'pending') return execution;
  return {
    ...execution,
    title: draft.title,
    description: draft.description,
    steps: draft.steps,
    riskNote: draft.riskNote,
    status: 'awaiting-approval',
    progress: { concluded: 0, total: draft.steps.length },
  };
};

/** 사용자가 계획을 승인함 — 불변식: awaiting-approval 상태여야 함 */
export const planConfirmed = (
  execution: PlanExecution,
  approverId: string,
): PlanExecution => {
  if (execution.status !== 'awaiting-approval') return execution;
  return { ...execution, status: 'conducting', approvedBy: approverId };
};

/** 에이전트가 이 단계에서 조정을 요청함 */
export const coordinationRequested = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => ({
  ...execution,
  steps: execution.steps.map(s =>
    s.id === stepId ? { ...s, status: 'awaiting-approval' } : s
  ),
});

/** 조정이 해결되어 단계가 재개됨 */
export const coordinationResolvedAt = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => ({
  ...execution,
  steps: execution.steps.map(s =>
    s.id === stepId ? { ...s, status: 'conducting' } : s
  ),
});

/** 단계가 완결됨 */
export const stepConcluded = (
  execution: PlanExecution,
  stepId: string,
): PlanExecution => {
  const steps = execution.steps.map(s =>
    s.id === stepId ? { ...s, status: 'concluded' as ExecutionStatus } : s
  );
  const concluded = steps.filter(s => s.status === 'concluded').length;
  const allDone = concluded === steps.length;
  return {
    ...execution,
    steps,
    progress: { concluded, total: steps.length },
    status: allDone ? 'concluded' : execution.status,
  };
};

/** 현재 진행률 계산 */
export const progressOf = (
  execution: PlanExecution,
): { concluded: number; total: number } => ({
  concluded: execution.steps.filter(s => s.status === 'concluded').length,
  total: execution.steps.length,
});

/** 현재 조정 대기 중인 단계 목록 */
export const pendingAdjustments = (execution: PlanExecution): ExecutionStep[] =>
  execution.steps.filter(s => s.status === 'awaiting-approval');

/** dependsOn 조건이 충족되어 지금 시작할 수 있는 단계 목록 */
export const readySteps = (execution: PlanExecution): ExecutionStep[] => {
  const concluded = new Set(
    execution.steps.filter(s => s.status === 'concluded').map(s => s.id)
  );
  return execution.steps.filter(
    s => s.status === 'pending' && s.dependsOn.every(dep => concluded.has(dep))
  );
};
