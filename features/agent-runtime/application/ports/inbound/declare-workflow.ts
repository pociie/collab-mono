import type { ExecutionPolicy } from '../../../domain/workflow-declaration/index.js';
import type { HandoffSpec } from '../../../domain/workflow-declaration/index.js';
import type { WorkflowSpec } from '../../../domain/workflow-declaration/index.js';

export type WorkflowDeclarationOutcome = { declarationId: string };

export interface DeclareWorkflow {
  conduct(input: {
    id: string;
    fromAgentId: string;
    toAgentId: string;
    handoff: HandoffSpec;
    spec?: Partial<WorkflowSpec>;
    policy?: Partial<ExecutionPolicy>;
  }): WorkflowDeclarationOutcome;
}
