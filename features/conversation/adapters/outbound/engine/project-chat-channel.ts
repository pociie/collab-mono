import type { AgentWorkflow, WorkflowStep as EngineWorkflowStep } from '@collab/engine';
import type { AgentKind } from '../../../domain/execution/execution.js';
import type { WorkflowDefinition, WorkflowStep } from '../../../domain/workflow/workflow-definition.js';

export type EngineChatProjection = {
  workflowDefinition: WorkflowDefinition;
};

/**
 * engine/ast의 AgentWorkflow를 chat 모듈의 WorkflowDefinition으로 투영한다.
 * 채널 개설 시 workflowRef에 대응하는 실행 레시피를 공급하는 데 사용한다.
 */
export const createEngineChatProjection = (
  workflow: AgentWorkflow,
): EngineChatProjection => ({
  workflowDefinition: toWorkflowDefinition(workflow),
});

const toWorkflowDefinition = (workflow: AgentWorkflow): WorkflowDefinition => ({
  id: workflow.id,
  title: workflow.id,
  description: `Workflow for goal ${workflow.goalId}`,
  steps: workflow.steps.map(toWorkflowStep),
});

const toWorkflowStep = (step: EngineWorkflowStep): WorkflowStep => ({
  id: step.id,
  agentKind: normalizeAgentKind(step.agent),
  instructions: step.promptTemplateId ?? '',
  tools: [],
  requiredApproval: false,
  dependsOn: [],
});

const AGENT_KIND_MAP: Record<string, AgentKind> = {
  spec:   'spec',
  code:   'code',
  design: 'design',
  qa:     'qa',
  doc:    'doc',
};

const normalizeAgentKind = (
  agent: string,
): AgentKind =>
  AGENT_KIND_MAP[agent] ?? 'spec';
