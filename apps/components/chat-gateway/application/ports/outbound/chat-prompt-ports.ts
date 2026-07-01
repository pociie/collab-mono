import type { AgentRuntimeUserProfile } from '@collab/feature-agent-runtime';
import type {
  ContextReviewer,
  WorkflowAIClient,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '@collab/feature-agent-runtime';
import type {
  ApprovalRequestDto,
  ChatRequestRefDto,
  OrchestratorRunDto,
  RunStatus,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
  ChatTaskRefDto,
} from '../../services/types.js';
import type { PromptRunLookup } from '../../services/prompt/chat-prompt-composer.js';
import type { SessionPersistence } from '../../services/session/session-persistence.js';

export const TEAM_MODEL_SETTINGS_READER = Symbol('TEAM_MODEL_SETTINGS_READER');
export const MODEL_CLIENT_FACTORY = Symbol('MODEL_CLIENT_FACTORY');
export const AGENT_RUNTIME_PROFILE_READER = Symbol('AGENT_RUNTIME_PROFILE_READER');
export const CHAT_PROMPT_CLIENT_PUBLISHER = Symbol('CHAT_PROMPT_CLIENT_PUBLISHER');
export const WORKSPACE_DOCUMENT_READER = Symbol('WORKSPACE_DOCUMENT_READER');
export const CHAT_CONTEXT_REVIEWER_FACTORY = Symbol('CHAT_CONTEXT_REVIEWER_FACTORY');
export const WORKFLOW_MODIFICATION_PARSER = Symbol('WORKFLOW_MODIFICATION_PARSER');
export const RUN_STORE = Symbol('RUN_STORE');
export const RUN_GATEWAY_PUBLISHER = Symbol('RUN_GATEWAY_PUBLISHER');
export const RUN_SESSION_PERSISTENCE = Symbol('RUN_SESSION_PERSISTENCE');
export const RUN_QUALITY_OBSERVER = Symbol('RUN_QUALITY_OBSERVER');

export interface ModelProviderDto {
  id: string;
  kind: 'anthropic' | 'openai' | 'ollama';
  baseUrl?: string;
  models: string[];
}

export interface ModelAuthEntryDto {
  providerId: string;
  selectedModel?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  toolPolicy?: {
    executionProfile?: 'strict' | 'guided' | 'loosePersonal';
    webSearch?: 'disabled' | 'allowed';
    browserFetch?: 'disabled' | 'allowed';
    fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
    shellCommand?: 'disabled' | 'readOnly' | 'allowed';
    workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
    providerNativeTools?: 'disabled' | 'allowed';
    approvedRoots?: string[];
    blockedPatterns?: string[];
  };
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  authenticated?: boolean;
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
  checkedAt?: string;
}

export interface LocalAgentDefinitionDto {
  id: string;
  name?: string;
  tier: 'team' | 'personal';
  scope: string[];
  instructions?: string;
  skills?: string[];
  mcps?: string[];
  initScript?: string;
}

export interface TeamAgentPolicyDto {
  allowModelOverride: boolean;
  allowInstructionAppend: boolean;
  requiresApproval: boolean;
  preferredModel: string;
  preferredProvider?: string;
}

export interface CollabAgentEntryDto {
  agent: LocalAgentDefinitionDto;
  policy: TeamAgentPolicyDto;
}

export interface LocalWorkflowDeclarationDto {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  spec: { trigger: string; context: string; autoRoute: boolean };
  policy: { maxSessionWait: string; maxCoordination: number };
  confidencePolicy?: {
    threshold: number;
    spawnBudgetHint: number;
    lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
  markdown?: string;
}

export interface TeamModelSettings {
  defaultModel?: string;
  modelProviders: ModelProviderDto[];
  modelAuth: ModelAuthEntryDto[];
  entries: CollabAgentEntryDto[];
  declarations: LocalWorkflowDeclarationDto[];
}

export interface ServerAIClientRequest {
  readonly providers: readonly ModelProviderDto[];
  readonly auth: readonly ModelAuthEntryDto[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
}

export interface ServerAIClientResolution {
  readonly client: WorkflowAIClient | null;
  readonly error?: string;
}

export interface TeamModelSettingsReader {
  read(teamId: string, userId: string): Promise<TeamModelSettings>;
}

export interface ModelClientFactory {
  create(request: ServerAIClientRequest): ServerAIClientResolution;
}

export interface AgentRuntimeProfileReader {
  read(userId: string): Promise<AgentRuntimeUserProfile | undefined>;
}

export interface DocumentBodySummary {
  title: string;
  body: string;
  truncated: boolean;
}

export interface WorkspaceDocumentReader {
  readDocumentBody(teamId: string, documentId: string): Promise<DocumentBodySummary | null>;
}

export interface ChatContextReviewerFactory {
  create(input: {
    aiClient: WorkflowAIClient;
    model?: string;
    provider?: string;
  }): ContextReviewer;
}

export interface StepContextDto {
  goalId: string;
  goalTitle: string;
  agentId: string;
  agentRole: string;
  index: number;
}

export type WorkflowModification =
  | { kind: 'reorder'; goalId: string; newIndex: number }
  | { kind: 'set_parallel'; goalId1: string; goalId2: string }
  | { kind: 'unset_parallel'; goalId: string }
  | { kind: 'toggle_approval'; goalId: string; requiresApproval: boolean }
  | { kind: 'change_agent'; goalId: string; newAgentId: string }
  | { kind: 'append_instruction'; goalId: string; text: string }
  | { kind: 'change_model'; goalId: string; model: string; provider?: string }
  | { kind: 'remove_step'; goalId: string };

export interface WorkflowModificationParser {
  parse(input: {
    text: string;
    stepContext: StepContextDto[];
    aiClient: WorkflowAIClient;
  }): Promise<WorkflowModification | null>;
}

export type ChatPromptClientPort = {
  emit(event: string, payload: unknown): void;
};

export interface ChatPromptClientPublisher {
  replyStarted(client: ChatPromptClientPort, input: {
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
    startedAt: number;
  }): void;
  replyError(client: ChatPromptClientPort, input: {
    message: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void;
  replyDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void;
  reasoningDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void;
  traceEvent(client: ChatPromptClientPort, input: {
    event: WorkflowAITraceEvent | Record<string, unknown>;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void;
  streamEvent(client: ChatPromptClientPort, event: WorkflowAIStreamEvent, refs: {
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void;
  approvalRequested(client: ChatPromptClientPort, approval: ApprovalRequestDto): void;
  replyCompleted(client: ChatPromptClientPort, input: {
    content: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
    completedAt: number;
  }): void;
}

export type ChatRunClientPort = {
  emit(event: string, payload: unknown): void;
};

export type RunStatusSnapshot = {
  now: string;
  activeOrchestratorRuns: OrchestratorRunDto[];
  activeSubAgentRuns: SubAgentRunDto[];
  recentCompletedOrchestratorRuns: OrchestratorRunDto[];
  recentCompletedSubAgentRuns: SubAgentRunDto[];
  recentFailedRuns: Array<OrchestratorRunDto | SubAgentRunDto>;
  tracesByRunId: Record<string, RunTraceEventDto[]>;
  manifestsById: Record<string, RuntimeManifestSnapshotDto>;
  pendingApprovals: ApprovalRequestDto[];
};

export interface RunStore {
  promptRunLookup(): PromptRunLookup;
  hasOrchestratorRun(runId: string): boolean;
  hasSubAgentRun(runId: string): boolean;
  getOrchestratorRun(runId: string): OrchestratorRunDto | undefined;
  getSubAgentRun(runId: string): SubAgentRunDto | undefined;
  saveOrchestratorRun(run: OrchestratorRunDto): void;
  saveSubAgentRun(run: SubAgentRunDto): void;
  appendTrace(trace: RunTraceEventDto): void;
  tracesFor(runId: string): RunTraceEventDto[];
  latestTrace(runId: string, type: RunTraceEventDto['type']): RunTraceEventDto | undefined;
  recordManifestSnapshot(manifest: RuntimeManifestSnapshotDto): void;
  markCancelled(runId: string): void;
  isCancelled(run: OrchestratorRunDto | SubAgentRunDto | undefined): boolean;
  consensusOutputsFor(orchestratorRun: OrchestratorRunDto): SubAgentRunDto[];
  statusSnapshot(pendingApprovals: readonly ApprovalRequestDto[]): RunStatusSnapshot;
  publicStatusView(snapshot: RunStatusSnapshot): unknown;
}

export interface RunGatewayPublisher {
  emitOrchestratorRun(client: ChatRunClientPort, run: OrchestratorRunDto, event?: string): void;
  emitSubAgentRun(client: ChatRunClientPort, run: SubAgentRunDto, event?: string): void;
  emitRunTrace(client: ChatRunClientPort, trace: RunTraceEventDto): void;
  emitManifestSnapshot(client: ChatRunClientPort, manifest: RuntimeManifestSnapshotDto): void;
}

export interface RunSessionPersistence {
  attachOrchestratorRun(run: OrchestratorRunDto, content: string, persist?: SessionPersistence): void;
  attachSubAgentRun(run: SubAgentRunDto, orchestratorRunId: string): void;
  appendTrace(trace: RunTraceEventDto): void;
  updateRunStatus(runId: string, status: RunStatus | undefined): void;
  appendRunOutput(run: SubAgentRunDto, output: SubAgentRunDto['output']): void;
  appendAssistantMessage(run: OrchestratorRunDto, finalAnswer: string | undefined): void;
  appendManifest(manifest: RuntimeManifestSnapshotDto): void;
}

export interface RunQualityObserver {
  consensusTraceFor(input: {
    orchestratorRun: OrchestratorRunDto;
    subAgentRuns: readonly SubAgentRunDto[];
  }): Omit<RunTraceEventDto, 'id' | 'ts'> | undefined;
  recordSubAgentObservation(input: {
    run: SubAgentRunDto;
    status: RunStatus;
    traces: readonly RunTraceEventDto[];
    latestConfidenceTrace?: RunTraceEventDto;
  }): void;
  recordOrchestratorObservation(input: {
    run: OrchestratorRunDto;
    status: RunStatus;
    traces: readonly RunTraceEventDto[];
    latestConsensusTrace?: RunTraceEventDto;
  }): void;
}
