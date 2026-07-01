import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  WorkspaceEditPlanningPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  GenerateStructuredOutput,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  generateWorkspaceEditPlan,
  type WorkspaceEditPlanGenerationInput,
  type WorkspaceEditPlanGenerationResult,
} from './workspace-edit-plan-generator.js';
import type {
  SubAgentReasoningTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface WorkspaceEditPlanGenerator {
  (input: WorkspaceEditPlanGenerationInput): Promise<WorkspaceEditPlanGenerationResult>;
}

export interface WorkspaceEditPlanCreationContext {
  readonly client: ChatPromptClientPort;
  readonly clientPublisher: WorkspaceEditPlanningPublisher;
  readonly runs: SubAgentReasoningTraceCollaboration;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly generatePlan: WorkspaceEditPlanGenerator;
}

export interface WorkspaceEditPlanCreationContextInput {
  readonly client: ChatPromptClientPort;
  readonly clientPublisher: WorkspaceEditPlanningPublisher;
  readonly runs: SubAgentReasoningTraceCollaboration;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly generatePlan?: WorkspaceEditPlanGenerator;
}

export const createWorkspaceEditPlanCreationContext = (
  input: WorkspaceEditPlanCreationContextInput,
): WorkspaceEditPlanCreationContext => ({
  client: input.client,
  clientPublisher: input.clientPublisher,
  runs: input.runs,
  generateStructuredOutput: input.generateStructuredOutput,
  generatePlan: input.generatePlan ?? generateWorkspaceEditPlan,
});
