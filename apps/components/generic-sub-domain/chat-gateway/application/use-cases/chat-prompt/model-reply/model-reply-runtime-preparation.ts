import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { EvaluateContextSufficiency } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { HandoffReloadRequestStore } from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type { PrepareRuntimeExecution } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';

import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { ManifestRecordingCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunRuntimePreparation,
  type PrepareRuntimeManifest,
  type PromptRunRuntimePreparer,
} from '../prompt-run/runtime/prompt-run-runtime-preparation.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export interface ModelReplyRuntimePreparationInput {
  readonly subAgentRun: SubAgentRun;
  readonly providerId?: string;
  readonly model?: string;
  readonly outputContractRef?: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly requestRefId: string;
  readonly primaryFlowId: string;
  readonly userRequest: string;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class ModelReplyRuntimePreparation {
  private constructor(private readonly runtimePreparation: PromptRunRuntimePreparer) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: ManifestRecordingCollaboration;
    readonly prepareRuntimeExecution: PrepareRuntimeExecution;
    readonly evaluateSufficiency: EvaluateContextSufficiency;
    readonly handoffReloadRequests?: HandoffReloadRequestStore;
    readonly prepareRuntimeManifest?: PrepareRuntimeManifest;
  }): ModelReplyRuntimePreparation {
    return new ModelReplyRuntimePreparation(
      PromptRunRuntimePreparation.from({
        client: input.client,
        runs: input.runs,
        prepareRuntimeExecution: input.prepareRuntimeExecution,
        evaluateSufficiency: input.evaluateSufficiency,
        handoffReloadRequests: input.handoffReloadRequests,
        prepareRuntimeManifest: input.prepareRuntimeManifest,
      }),
    );
  }

  prepare(input: ModelReplyRuntimePreparationInput): ManifestPreparationResult {
    return this.runtimePreparation.prepare({
      ...input,
      route: 'model_response',
    });
  }
}
