import type { WorkflowRegistry } from '../../../application/ports/outbound/workflow-registry.js';
import type { WorkflowDefinition } from '../../../domain/workflow/workflow-definition.js';

/**
 * WorkflowRegistry 어댑터.
 * engine/ast의 AgentWorkflow 컬렉션 또는 정적 정의 목록을 받아
 * WorkflowDefinition 조회를 제공한다.
 */
export const createAgentWorkflowRegistry = (
  definitions: WorkflowDefinition[],
): WorkflowRegistry => ({
  findDefinition(workflowId: string): WorkflowDefinition | undefined {
    return definitions.find(d => d.id === workflowId);
  },
});
