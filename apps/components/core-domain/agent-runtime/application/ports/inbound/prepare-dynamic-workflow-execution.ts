import type {
  DynamicWorkflowCompanionHandoff,
  DynamicWorkflowCompanionRunPlan,
  DynamicWorkflowContextSeed,
  DynamicWorkflowExecutionPreparation,
  DynamicWorkflowExecutionPreparationInput,
  DynamicWorkflowPreparedOutput,
  PrimaryAgentRunSummary,
} from '../../../domain/workflow-declaration/index.js';
import type { ChatRuntimeRoute } from '../../chat-runtime-policy.js';
import type { ExecuteDynamicWorkflowAgents } from './execute-dynamic-workflow-agents.js';

export type {
  DynamicWorkflowCompanionHandoff,
  DynamicWorkflowCompanionRunPlan,
  DynamicWorkflowContextSeed,
  DynamicWorkflowExecutionPreparation,
  DynamicWorkflowPreparedOutput,
  PrimaryAgentRunSummary,
};

export type PrepareDynamicWorkflowExecutionInput = Omit<
  DynamicWorkflowExecutionPreparationInput,
  'route' | 'routeProducesWorkspaceEditPlan'
> & {
  readonly route: ChatRuntimeRoute;
};

export interface PrepareDynamicWorkflowExecution {
  conduct(input: PrepareDynamicWorkflowExecutionInput): DynamicWorkflowExecutionPreparation;
  executeAgents?: ExecuteDynamicWorkflowAgents['conduct'];
}
