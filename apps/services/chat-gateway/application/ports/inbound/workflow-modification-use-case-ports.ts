import type {
  ChatPromptClientPort,
} from '../client/chat-client-port.js';
import type {
  WorkflowModification,
  WorkflowModificationStepContext,
} from '../../../domain/workflow-modification/index.js';

export const PARSE_WORKFLOW_MODIFICATION = Symbol('PARSE_WORKFLOW_MODIFICATION');

export interface WorkflowModificationParsingRequest {
  readonly teamId: string;
  readonly userId: string;
  readonly text: string;
  readonly stepContext: readonly WorkflowModificationStepContext[];
}

export interface ParseWorkflowModification {
  propose(input: WorkflowModificationParsingRequest): Promise<WorkflowModification | null>;
  proposeSafely(input: WorkflowModificationParsingRequest): Promise<WorkflowModification | null>;
  proposeForClient(
    client: ChatPromptClientPort,
    input: WorkflowModificationParsingRequest,
  ): Promise<void>;
}
