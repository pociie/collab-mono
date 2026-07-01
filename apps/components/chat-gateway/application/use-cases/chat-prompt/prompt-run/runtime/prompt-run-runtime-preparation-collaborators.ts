import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  PrepareRuntimeExecution,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  ManifestRecordingCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';
import {
  createRuntimeManifestPreparation,
  type ManifestPreparationResult,
  type RuntimeManifestPreparationRequest,
} from '../../runtime-manifest/runtime-manifest-preparation.js';

export interface RuntimeManifestPreparer {
  (
    client: ChatPromptClientPort,
    runs: ManifestRecordingCollaboration,
    prepareRuntimeExecution: PrepareRuntimeExecution,
    subAgentRun: SubAgentRun,
    input: RuntimeManifestPreparationRequest,
  ): ManifestPreparationResult;
}

export interface PrepareRuntimeManifest extends RuntimeManifestPreparer {}

export interface PromptRunRuntimePreparationContext {
  readonly client: ChatPromptClientPort;
  readonly runs: ManifestRecordingCollaboration;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly prepareRuntimeManifest: RuntimeManifestPreparer;
}

export interface PromptRunRuntimePreparationContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ManifestRecordingCollaboration;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly prepareRuntimeManifest?: RuntimeManifestPreparer;
}

export const createPromptRunRuntimePreparationContext = (
  input: PromptRunRuntimePreparationContextInput,
): PromptRunRuntimePreparationContext => ({
  client: input.client,
  runs: input.runs,
  prepareRuntimeExecution: input.prepareRuntimeExecution,
  evaluateSufficiency: input.evaluateSufficiency,
  handoffReloadRequests: input.handoffReloadRequests,
  prepareRuntimeManifest: input.prepareRuntimeManifest ?? createRuntimeManifestPreparation,
});
