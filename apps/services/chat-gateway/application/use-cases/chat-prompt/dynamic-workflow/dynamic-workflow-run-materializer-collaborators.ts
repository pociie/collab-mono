import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunDynamicWorkflowCompanionContractSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowRunMaterializationCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';

import {
  DynamicWorkflowCompanionMaterializationRecording,
} from './dynamic-workflow-companion-materialization-recording.js';

export interface DynamicWorkflowCompanionMaterializationRecorder {
  record(input: {
    readonly companionRun: SubAgentRun;
    readonly contract: PromptRunDynamicWorkflowCompanionContractSnapshot;
  }): SubAgentRun;
}

export interface DynamicWorkflowRunMaterializerContext {
  readonly companionMaterialization: DynamicWorkflowCompanionMaterializationRecorder;
}

export interface DynamicWorkflowRunMaterializerContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: DynamicWorkflowRunMaterializationCollaboration;
  readonly companionMaterialization?: DynamicWorkflowCompanionMaterializationRecorder;
}

export const createDynamicWorkflowRunMaterializerContext = (
  input: DynamicWorkflowRunMaterializerContextInput,
): DynamicWorkflowRunMaterializerContext => ({
  companionMaterialization: input.companionMaterialization ?? DynamicWorkflowCompanionMaterializationRecording.from({
    client: input.client,
    runs: input.runs,
  }),
});
