import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRunCompletionCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface RuntimeTextCompletionTimestampProvider {
  (): number;
}

export interface RuntimeTextResponseCompletionContext {
  readonly client: ChatPromptClientPort;
  readonly runs: SubAgentRunCompletionCollaboration;
  readonly now: RuntimeTextCompletionTimestampProvider;
}

export interface RuntimeTextResponseCompletionContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: SubAgentRunCompletionCollaboration;
  readonly now?: RuntimeTextCompletionTimestampProvider;
}

export const createRuntimeTextResponseCompletionContext = (
  input: RuntimeTextResponseCompletionContextInput,
): RuntimeTextResponseCompletionContext => ({
  client: input.client,
  runs: input.runs,
  now: input.now ?? Date.now,
});
