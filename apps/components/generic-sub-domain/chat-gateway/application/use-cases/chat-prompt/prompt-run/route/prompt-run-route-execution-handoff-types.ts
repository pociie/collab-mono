import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../../domain/prompt-run/index.js';
import type {} from '../../../../../domain/prompt-run/index.js';
import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { EvaluateContextSufficiency } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
} from '../../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptHistoryEntry,
} from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRouteWorkflowExpectation } from '../readiness/prompt-run-route-workflow-expectation.js';

import type { ExecutionSurface } from '../../../../ports/outbound/runtime/agent-runtime-driver.js';
import type {
  GenerateAgentReply,
  GenerateStructuredOutput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunLookup } from '../../../../ports/outbound/run/prompt-run-lookup.js';
import type {
  PromptRouteControl,
  PromptRouteExecutionAuthority,
} from '../../prompt-route/index.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { ModelReplyEffectiveAttachment } from '../../model-reply/model-reply-execution-context.js';
import type { PromptRunRouteExecutionBaseHandoffSnapshot } from './prompt-run-route-execution-base-handoff.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ConversationExecutionScopeBinding } from '../../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export interface StatusReportHandoffInput extends PromptRunRouteExecutionBaseHandoffSnapshot {
  readonly content: string;
  readonly generateAgentReply: GenerateAgentReply;
}

export interface WorkspaceEditHandoffInput extends PromptRunRouteExecutionBaseHandoffSnapshot {
  readonly request: SubmitPromptRequest;
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly effectiveAttachments?: readonly ModelReplyEffectiveAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: PromptRouteExecutionAuthority;
}

export interface ModelReplyHandoffInput extends PromptRunRouteExecutionBaseHandoffSnapshot {
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly generateAgentReply: GenerateAgentReply;
  readonly effectiveAttachments?: readonly ModelReplyEffectiveAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
}

export interface PromptRunRouteExecutionHandoffInput {
  readonly client: ChatPromptClientConnectionPort;
  readonly request: SubmitPromptRequest;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly executionSurface?: ExecutionSurface;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  /** Private carrier, retained by all internal route branches only. */
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly effectiveAttachments?: readonly {
    readonly path: string;
    readonly name: string;
    readonly content?: string;
  }[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: PromptRouteExecutionAuthority;
}
