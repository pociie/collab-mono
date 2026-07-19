import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

import type {
  SubAgentRunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  RuntimeTextResponseCompletion,
  type RuntimeTextCompletionInput,
} from '../runtime-text/runtime-text-response-completion.js';

export interface DynamicWorkflowCompanionRunCompleter {
  complete(input: RuntimeTextCompletionInput): SubAgentRun;
}

export interface DynamicWorkflowCompanionRunLifecycleContext {
  readonly client: ChatPromptClientPort;
  readonly runs: SubAgentRunTraceCollaboration;
  readonly now: () => number;
  readonly completion: DynamicWorkflowCompanionRunCompleter;
}

export interface DynamicWorkflowCompanionRunLifecycleContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: SubAgentRunTraceCollaboration;
  readonly now?: () => number;
  readonly completion?: DynamicWorkflowCompanionRunCompleter;
}

export const createDynamicWorkflowCompanionRunLifecycleContext = (
  input: DynamicWorkflowCompanionRunLifecycleContextInput,
): DynamicWorkflowCompanionRunLifecycleContext => {
  const now = input.now ?? Date.now;
  return {
    client: input.client,
    runs: input.runs,
    now,
    completion: input.completion ?? RuntimeTextResponseCompletion.from({
      client: input.client,
      runs: input.runs,
      now,
    }),
  };
};
