import type {
  ChatRunClientPort,
} from '../client/chat-client-port.js';
import type {
  PromptRunCancellationRequestInput,
} from '../../../domain/prompt-run/index.js';

export const CANCEL_PROMPT_RUN = Symbol('CANCEL_PROMPT_RUN');

export interface CancelPromptRunRequest extends PromptRunCancellationRequestInput {}

export interface CancelPromptRun {
  cancel(client: ChatRunClientPort, request: CancelPromptRunRequest): void;
}
