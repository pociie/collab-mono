import type { HandoffSpec, WorkflowSpec, ExecutionPolicy } from '../../../domain/index.js';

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
