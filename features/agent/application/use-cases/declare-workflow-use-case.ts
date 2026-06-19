import { flowDeclared, defaultWorkflowSpec, defaultExecutionPolicy } from '../../domain/index.js';
import type { DeclareWorkflow, WorkflowDeclarationOutcome } from '../ports/inbound/declare-workflow.js';
import type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';

export const createDeclareWorkflowUseCase = (
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
): DeclareWorkflow => ({
  conduct({ id, fromAgentId, toAgentId, handoff, spec, policy }) {
    if (!agentRepo.findById(fromAgentId)) throw new Error(`Agent not found: ${fromAgentId}`);
    if (!agentRepo.findById(toAgentId))   throw new Error(`Agent not found: ${toAgentId}`);

    const decl = flowDeclared(
      id, fromAgentId, toAgentId, handoff,
      spec ? { ...defaultWorkflowSpec, ...spec } : defaultWorkflowSpec,
      policy ? { ...defaultExecutionPolicy, ...policy } : defaultExecutionPolicy,
    );
    declRepo.save(decl);
    return { declarationId: decl.id } satisfies WorkflowDeclarationOutcome;
  },
});
