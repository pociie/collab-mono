import type {
  PromptRunLifecycleStatus,
  PromptRunPromptHistoryEntry,
  RunTraceEvent,
  RuntimeManifestLoadedContext,
  RuntimeManifestSnapshot,
  PromptRunSessionRecallHit,
  PromptRunSessionRecallKind,
  PromptRunSessionRunKind,
  PromptRunSessionRunRecallSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeSessionAgentBindingSnapshot,
  RuntimeSessionAssignmentSnapshot,
  RuntimeSessionCompositionSnapshot,
  RuntimeSessionDecisionSnapshot,
  RuntimeSessionEventSnapshot,
  RuntimeSessionOwnershipClaimSnapshot,
  RuntimeSessionState,
} from '../runtime/agent-runtime-driver.js';

export const RUN_SESSION_PERSISTENCE = Symbol('RUN_SESSION_PERSISTENCE');
export const RUN_SESSION_PERSISTENCE_RESOLVER = Symbol('RUN_SESSION_PERSISTENCE_RESOLVER');

export interface ChatSessionManifestHandoff {
  readonly flow?: RuntimeManifestSnapshot['handoff'];
  readonly package: NonNullable<RuntimeManifestSnapshot['handoffPackage']>;
}

export interface ChatSessionRecallStore {
  ensureSession(input: {
    readonly sessionId: string;
    readonly teamId?: string;
    readonly projectId?: string;
    readonly workspacePath?: string;
    readonly createdAt: number;
  }): Promise<void>;
  appendMessage(input: {
    readonly sessionId: string;
    readonly messageId: string;
    readonly requestRefId?: string;
    readonly role: PromptRunPromptHistoryEntry['role'];
    readonly content: string;
    readonly createdAt: number;
    readonly parentMessageId?: string;
  }): Promise<void>;
  appendRun(input: {
    readonly sessionId: string;
    readonly runId: string;
    readonly requestRefId?: string;
    readonly kind: PromptRunSessionRunKind;
    readonly status: PromptRunLifecycleStatus;
    readonly agentLabel?: string;
    readonly instruction?: string;
    readonly manifestSnapshotId?: string;
    readonly createdAt: number;
    readonly outputSummary?: string;
  }): Promise<void>;
  appendRunOutput(input: {
    readonly sessionId: string;
    readonly runId: string;
    readonly source: string;
    readonly summary: string;
    readonly content?: string;
    readonly createdAt: number;
  }): Promise<void>;
  updateRunStatus(runId: string, status: PromptRunLifecycleStatus): Promise<void>;
  appendTrace(input: {
    readonly sessionId: string;
    readonly traceId: string;
    readonly runId: string;
    readonly type: RunTraceEvent['type'];
    readonly status?: RunTraceEvent['status'];
    readonly summary: string;
    readonly detail?: RunTraceEvent['detail'];
    readonly createdAt: number;
  }): Promise<void>;
  appendManifest(input: {
    readonly sessionId: string;
    readonly manifestSnapshotId: string;
    readonly runId: string;
    readonly provider?: string;
    readonly model?: string;
    readonly loadedContext?: readonly RuntimeManifestLoadedContext[];
    readonly handoff?: RuntimeManifestSnapshot['handoff'] | ChatSessionManifestHandoff;
    readonly createdAt: number;
  }): Promise<void>;
  appendComposition?(input: RuntimeSessionCompositionSnapshot): Promise<void>;
  appendAgentBinding?(input: RuntimeSessionAgentBindingSnapshot): Promise<void>;
  appendAssignment?(input: RuntimeSessionAssignmentSnapshot): Promise<void>;
  updateAssignmentStatus?(
    assignmentId: string,
    status: PromptRunLifecycleStatus,
    updatedAt: string,
  ): Promise<void>;
  appendOwnershipClaim?(input: RuntimeSessionOwnershipClaimSnapshot): Promise<void>;
  appendDecision?(input: RuntimeSessionDecisionSnapshot): Promise<void>;
  appendSessionEvent?(input: RuntimeSessionEventSnapshot): Promise<void>;
  updateSessionState?(
    sessionId: string,
    state: RuntimeSessionState,
    updatedAt: string,
  ): Promise<void>;
  search(input: {
    readonly sessionId?: string;
    readonly query: string;
    readonly kinds?: readonly PromptRunSessionRecallKind[];
    readonly limit?: number;
  }): Promise<readonly PromptRunSessionRecallHit[]>;
  getRunRecall(runId: string): Promise<PromptRunSessionRunRecallSnapshot | null>;
}

export interface SessionPersistence {
  readonly store: ChatSessionRecallStore;
  readonly sessionId: string;
  readonly teamId?: string;
  readonly projectId?: string;
  readonly workspacePath?: string;
}

export interface SessionPersistenceResolver {
  resolve(input: {
    readonly workspacePath: string | undefined;
    readonly teamId?: string;
    readonly projectId?: string;
    /** Explicit work-session identity. Omit to retain workspace recall continuity. */
    readonly workSessionId?: string;
  }): SessionPersistence | undefined;
}
