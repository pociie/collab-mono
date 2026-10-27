import type { ChatPromptClientConnectionPort } from '../client/chat-client-port.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../domain/prompt-run/index.js';

export const SUBMIT_PROMPT = Symbol('SUBMIT_PROMPT');

export interface PromptSubmissionAttachment extends PromptRunPromptFileAttachment {}

export interface PromptSubmissionHistoryEntry extends PromptRunPromptHistoryEntry {}

export type PromptExecutionShape =
  | {
      readonly kind: 'direct_response';
    }
  | {
      readonly kind: 'sourced_inspection';
      readonly mutationIntent: 'none';
    }
  | {
      readonly kind: 'bounded_task';
      readonly primaryTaskBoundaryRef: string;
      readonly outputContractRef: string;
    };

export interface SubmitPromptRequest {
  readonly teamId: string;
  readonly userId: string;
  readonly content: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
  readonly attachments?: readonly PromptSubmissionAttachment[];
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  /** Selects one of multiple runtime work sessions inside the workspace. */
  readonly workSessionId?: string;
  readonly executionShape?: PromptExecutionShape;
  readonly requestRef?: PromptRunRequestRef;
  readonly history: readonly PromptSubmissionHistoryEntry[];
  readonly taskRef?: PromptRunTaskRef;
}

export interface SubmittedPromptRequest extends SubmitPromptRequest {
  readonly requestRef: PromptRunRequestRef;
  readonly workspacePath?: string;
}

export interface SubmitPrompt {
  send(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest): Promise<void>;
}
