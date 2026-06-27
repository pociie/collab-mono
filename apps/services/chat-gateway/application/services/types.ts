import type {
  ConversationRequestRef,
  ConversationTaskRef,
} from '@collab/feature-conversation';

export type GitDiffFileSummary = {
  path: string;
  additions?: number;
  deletions?: number;
  binary?: boolean;
  status?: string;
  patch?: string;
};

export type ChatContextRefDto =
  | {
      kind: 'chat_message';
      id: string;
      label: string;
      excerpt: string;
      content: string;
    }
  | {
      kind: 'workspace_file';
      path: string;
      name: string;
      content?: string;
      truncated?: boolean;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role?: 'target' | 'context';
      tree?: string;
      fileCount?: number;
      contextFiles?: Array<{ name: string; path: string; content: string; truncated: boolean }>;
    }
  | {
      kind: 'mission_doc';
      id: string;
      label: string;
      excerpt?: string;
      body?: string;
    }
  | {
      kind: 'git_diff';
      id: string;
      label: string;
      excerpt?: string;
      summary?: string;
      files?: GitDiffFileSummary[];
    }
  | {
      kind: 'orchestrator_run';
      runId: string;
      label: string;
      excerpt?: string;
      userInstruction?: string;
      finalAnswer?: string;
      recalled?: boolean;
    }
  | {
      kind: 'sub_agent_run';
      runId: string;
      label: string;
      excerpt?: string;
      instruction?: string;
      outputContent?: string;
      recalled?: boolean;
    };

export type WorkspaceEditPlan = {
  summary: string;
  files: Array<{
    path: string;
    action: 'create' | 'update';
    content: string;
  }>;
  verification?: string[];
};

export type ChatTaskRefDto = ConversationTaskRef;

export type ChatRequestRefDto = ConversationRequestRef;

export type ApprovalStatusDto = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type ApprovalRequestDto = {
  id: string;
  orchestratorRunId: string;
  subAgentRunId: string;
  requestRefId: string;
  title: string;
  summary: string;
  reason: string;
  action: 'workspace_edit' | 'tool_use' | 'shell_command';
  status: ApprovalStatusDto;
  requestedAt: number;
  resolvedAt?: number;
  files?: Array<{ path: string; action: 'create' | 'update'; patch?: string }>;
};

export type PendingWorkspaceApproval = {
  approval: ApprovalRequestDto;
  socketId: string;
  workspacePath: string;
  plan: WorkspaceEditPlan;
  requestRef: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
};

export type RunStatus = 'queued' | 'running' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';

export type OrchestratorRunDto = {
  id: string;
  requestRefId: string;
  userInstruction: string;
  status: RunStatus;
  contextRefs: ChatContextRefDto[];
  subAgentRunIds: string[];
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  finalAnswer?: string;
  reasoningStream?: string;
  boundFlowIds?: string[];
};

export type SubAgentRunDto = {
  id: string;
  orchestratorRunId: string;
  label: string;
  purpose: string;
  instruction: string;
  status: RunStatus;
  contextRefs: ChatContextRefDto[];
  providerId?: string;
  model?: string;
  manifestSnapshotId?: string;
  flowId?: string;
  output?: {
    kind: 'text' | 'structured' | 'workspace_edit' | 'error';
    summary: string;
    content?: string;
    data?: unknown;
  };
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  reasoningStream?: string;
};

export type RunTraceEventDto = {
  id: string;
  runId: string;
  runKind: 'orchestrator' | 'sub_agent';
  ts: number;
  type:
    | 'instruction_created'
    | 'context_resolved'
    | 'model_started'
    | 'reasoning_delta'
    | 'tool_call'
    | 'tool_result'
    | 'web_fetch'
    | 'file_plan'
    | 'file_edit'
    | 'verification'
    | 'handoff'
    | 'context_inspection'
    | 'context_compaction'
    | 'context_sufficiency'
    | 'confidence'
    | 'consensus'
    | 'output_created'
    | 'error';
  status?: 'running' | 'success' | 'failed';
  summary: string;
  detail?: unknown;
};

export type RuntimeManifestSnapshotDto = {
  id: string;
  runId: string;
  providerId?: string;
  model?: string;
  workspacePath?: string;
  instructions?: string;
  toolPolicy?: string;
  skills: Array<{ name: string; source: string; path?: string; description?: string }>;
  mcps: Array<{ name: string; transport?: string; command?: string; description?: string }>;
  initScripts: string[];
  loadedContext?: Array<{
    kind: ChatContextRefDto['kind'] | 'workspace_root' | 'agent_instruction' | 'session_recall';
    label: string;
    path?: string;
    excerpt?: string;
  }>;
  handoff?: {
    flowId: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    context?: string;
    policy?: {
      maxSessionWait?: string;
      maxCoordination?: number;
    };
    confidencePolicy?: {
      threshold: number;
      spawnBudgetHint: number;
      lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
    };
  };
  agentProfile?: {
    activeTeamId: string;
    activeProjectId: string;
    assignedWorkAreaIds: string[];
    overrideCount: number;
    authenticatedModelCount: number;
  };
};
