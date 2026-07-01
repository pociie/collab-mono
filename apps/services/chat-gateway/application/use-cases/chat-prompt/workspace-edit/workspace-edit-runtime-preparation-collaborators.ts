import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  EvaluateContextSufficiency,
  PrepareRuntimeExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type {
  ManifestRecordingCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import {
  PromptRunRuntimePreparation,
  type PrepareRuntimeManifest,
  type PromptRunRuntimePreparer,
} from '../prompt-run/runtime/prompt-run-runtime-preparation.js';

export interface WorkspaceEditRuntimePreparationContext {
  readonly runtimePreparation: PromptRunRuntimePreparer;
}

export interface WorkspaceEditRuntimePreparationContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ManifestRecordingCollaboration;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly prepareRuntimeManifest?: PrepareRuntimeManifest;
}

export const createWorkspaceEditRuntimePreparationContext = (
  input: WorkspaceEditRuntimePreparationContextInput,
): WorkspaceEditRuntimePreparationContext => ({
  runtimePreparation: PromptRunRuntimePreparation.from({
    client: input.client,
    runs: input.runs,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    evaluateSufficiency: input.evaluateSufficiency,
    handoffReloadRequests: input.handoffReloadRequests,
    prepareRuntimeManifest: input.prepareRuntimeManifest,
  }),
});
