import type { AgentKind } from '../execution/execution.js';

export type WorkflowStep = {
  id: string;
  agentKind: AgentKind;
  instructions: string;
  tools: string[];
  requiredApproval: boolean;
  dependsOn: string[];
};

export type WorkflowDefinition = {
  id: string;
  title: string;
  description: string;
  steps: WorkflowStep[];
};

/** 의존하는 단계가 없어 처음 시작할 수 있는 단계 목록 */
export const entrySteps = (definition: WorkflowDefinition): WorkflowStep[] =>
  definition.steps.filter(s => s.dependsOn.length === 0);

/** 특정 단계 완결 후 새롭게 시작 가능해지는 단계 목록 */
export const nextStepsAfter = (
  definition: WorkflowDefinition,
  concludedStepId: string,
): WorkflowStep[] =>
  definition.steps.filter(s => s.dependsOn.includes(concludedStepId));

/** ID로 단계 조회 */
export const findStep = (
  definition: WorkflowDefinition,
  stepId: string,
): WorkflowStep | undefined =>
  definition.steps.find(s => s.id === stepId);

/** 사용자 승인을 요구하는 단계가 있는지 */
export const hasApprovalGates = (definition: WorkflowDefinition): boolean =>
  definition.steps.some(s => s.requiredApproval);

/** 특정 단계의 모든 선행 단계가 완결된 상태인지 */
export const isStepReady = (
  definition: WorkflowDefinition,
  stepId: string,
  concludedStepIds: string[],
): boolean => {
  const step = findStep(definition, stepId);
  if (!step) return false;
  return step.dependsOn.every(dep => concludedStepIds.includes(dep));
};
