import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type {
  WorkspaceEditDynamicWorkflowReviewCollaboration,
} from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import {
  materializeDynamicWorkflowCompanionRuns,
  type DynamicWorkflowCompanionMaterializationInput,
} from '../dynamic-workflow/dynamic-workflow-run-materializer.js';
import {
  runDynamicWorkflowCompanions,
  type DynamicWorkflowCompanionExecutionInput,
} from '../dynamic-workflow/dynamic-workflow-companion-executor.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

export interface DynamicWorkflowCompanionMaterializer {
  (input: DynamicWorkflowCompanionMaterializationInput): readonly SubAgentRun[];
}

export interface DynamicWorkflowCompanionRunner {
  (input: DynamicWorkflowCompanionExecutionInput): Promise<readonly SubAgentRun[]>;
}

export interface WorkspaceEditDynamicWorkflowReviewContext {
  readonly client: ChatPromptClientPort;
  readonly runs: WorkspaceEditDynamicWorkflowReviewCollaboration;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly materializeCompanionRuns: DynamicWorkflowCompanionMaterializer;
  readonly runCompanions: DynamicWorkflowCompanionRunner;
}

export interface WorkspaceEditDynamicWorkflowReviewContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: WorkspaceEditDynamicWorkflowReviewCollaboration;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly materializeCompanionRuns?: DynamicWorkflowCompanionMaterializer;
  readonly runCompanions?: DynamicWorkflowCompanionRunner;
}

export const createWorkspaceEditDynamicWorkflowReviewContext = (
  input: WorkspaceEditDynamicWorkflowReviewContextInput,
): WorkspaceEditDynamicWorkflowReviewContext => ({
  client: input.client,
  runs: input.runs,
  prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
  prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
  generateAgentReply: input.generateAgentReply,
  materializeCompanionRuns: input.materializeCompanionRuns ?? materializeDynamicWorkflowCompanionRuns,
  runCompanions: input.runCompanions ?? runDynamicWorkflowCompanions,
});
