import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import {
  createWorkspaceEditRuntimePreparationContext,
  type WorkspaceEditRuntimePreparationContext,
  type WorkspaceEditRuntimePreparationContextInput,
} from './workspace-edit-runtime-preparation-collaborators.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export type {
  WorkspaceEditRuntimePreparationContext,
  WorkspaceEditRuntimePreparationContextInput,
} from './workspace-edit-runtime-preparation-collaborators.js';

export interface WorkspaceEditRuntimePreparationInput {
  readonly subAgentRun: SubAgentRun;
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath: string;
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

export class WorkspaceEditRuntimePreparation {
  private constructor(private readonly context: WorkspaceEditRuntimePreparationContext) {}

  static from(input: WorkspaceEditRuntimePreparationContextInput): WorkspaceEditRuntimePreparation {
    return new WorkspaceEditRuntimePreparation(createWorkspaceEditRuntimePreparationContext(input));
  }

  prepare(input: WorkspaceEditRuntimePreparationInput): ManifestPreparationResult {
    return this.context.runtimePreparation.prepare({
      ...input,
      route: 'workspace_edit_plan',
    });
  }
}
