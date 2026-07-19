import type { WorkflowRegistry } from '../../../application/ports/outbound/workflow-registry.js';
import type { AgentKind } from '../../../domain/execution/execution.js';
import type { WorkflowDefinition } from '../../../domain/workflow/workflow-definition.js';
import type { GoalWorkflowExecution } from '@collab/feature-workspace-model/read-model';

// D1: goal.GoalWorkflowExecution → chat.WorkflowDefinition ACL 어댑터
//
// GoalWorkflowExecution은 "실행 상태" 뷰이므로 instructions·tools 같은
// 완전한 실행 레시피를 담지 않는다. 프로토타입 단계에서는 아래 매핑으로 충분하다.
// Phase 3(SDK 연동) 시 instructions가 실제로 필요해지면 agent.WorkflowDeclaration
// 기반으로 전환한다 — 이 파일의 어댑터만 교체하면 chat 도메인은 변경되지 않는다.
const toWorkflowDefinition = (execution: GoalWorkflowExecution): WorkflowDefinition => ({
  id: execution.id,
  title: execution.goalId,
  description: '',
  steps: execution.steps.map((step, index) => ({
    id: step.id,
    agentKind: step.agent as AgentKind,
    instructions: step.promptTemplate?.purpose ?? '',
    tools: [],
    requiredApproval: step.pendingDecisions.some(d => d.blocking),
    dependsOn: index > 0 ? [execution.steps[index - 1].id] : [],
  })),
});

export const createGoalWorkflowRegistry = (
  executions: GoalWorkflowExecution[],
): WorkflowRegistry => ({
  findDefinition(workflowId: string): WorkflowDefinition | undefined {
    const execution = executions.find(e => e.id === workflowId);
    return execution ? toWorkflowDefinition(execution) : undefined;
  },
});
