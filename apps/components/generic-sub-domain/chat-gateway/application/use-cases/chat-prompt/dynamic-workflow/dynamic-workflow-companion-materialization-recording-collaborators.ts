import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  ManifestRecordingCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface DynamicWorkflowMaterializationTimestampProvider {
  (): number;
}

export interface DynamicWorkflowCompanionMaterializationRecordingContext {
  readonly client: ChatPromptClientPort;
  readonly runs: ManifestRecordingCollaboration;
  readonly now: DynamicWorkflowMaterializationTimestampProvider;
}

export interface DynamicWorkflowCompanionMaterializationRecordingContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ManifestRecordingCollaboration;
  readonly now?: DynamicWorkflowMaterializationTimestampProvider;
}

export const createDynamicWorkflowCompanionMaterializationRecordingContext = (
  input: DynamicWorkflowCompanionMaterializationRecordingContextInput,
): DynamicWorkflowCompanionMaterializationRecordingContext => ({
  client: input.client,
  runs: input.runs,
  now: input.now ?? Date.now,
});
