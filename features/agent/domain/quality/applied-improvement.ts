import type { ImprovementTarget } from './improvement-proposal.js';
import type { HarnessMetricId } from '../preset/harness-metric-config.js';
import type { AgentDefinition } from '../agent-definition/agent-definition.js';
import type { WorkflowDeclaration } from '../workflow-declaration/workflow-declaration.js';

export type AppliedImprovement = {
  readonly id: string;
  readonly proposalId: string;
  readonly appliedAt: Date;
  readonly autoApplied: boolean;
  readonly target: ImprovementTarget;
  readonly signalIds: HarnessMetricId[];
  readonly changeDescription: string;
  readonly rollbackSnapshot: {
    declarationSnapshot?: WorkflowDeclaration;
    agentSnapshot?: AgentDefinition;
  };
};
