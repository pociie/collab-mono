import type { StepContextDto } from '@collab/team-contracts';
import type { WorkflowModification } from '@/application/workflows/workflow-modification';

export type { StepContextDto };

// ── Inbound (client → server) ─────────────────────────────────────────────────

export interface ChatHistoryMessageDto {
  role: 'user' | 'assistant';
  content: string;
}

export type ChatReasoningEffort = 'low' | 'medium' | 'high';

// 로컬 파일 시스템 경로를 참조하는 첨부 파일 (chat 서비스와 동일 머신에서 읽음)
export interface ChatAttachmentDto {
  path: string;
  name: string;
  content?: string;
}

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
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role?: 'target' | 'context';
    }
  | {
      kind: 'mission_doc';
      id: string;
      label: string;
      excerpt?: string;
    }
  | {
      kind: 'git_diff';
      id: string;
      label: string;
      excerpt?: string;
      summary?: string;
      files?: Array<{
        path: string;
        additions?: number;
        deletions?: number;
        binary?: boolean;
        status?: string;
        patch?: string;
      }>;
    }
  | {
      kind: 'orchestrator_run';
      runId: string;
      label: string;
      excerpt?: string;
    }
  | {
      kind: 'sub_agent_run';
      runId: string;
      label: string;
      excerpt?: string;
    };

export interface ChatRequestRefDto {
  id: string;
  label: string;
  excerpt: string;
}

export interface ChatTaskRefDto {
  id: string;
  label: string;
  status?: 'queued' | 'running' | 'completed' | 'failed';
}

export type ChatTraceEventDto =
  | {
      type: 'step';
      label: string;
      content?: string;
    }
  | {
      type: 'tool';
      toolName: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
    }
  | {
      type: 'file';
      action: 'explored' | 'edited';
      count: number;
      paths?: readonly string[];
    }
  | {
      type: 'web';
      action: 'fetched' | 'rendered';
      url: string;
      status: string;
    }
  | {
      type: 'workspace_edit_plan';
      summary: string;
      fileCount: number;
    }
  | {
      type: 'workspace_file_edit';
      action: 'create' | 'update' | 'skip';
      path: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
    }
  | {
      type: 'verification';
      command: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
    }
  | {
      type: 'git_diff';
      status: 'success' | 'failed';
      summary: string;
      files: Array<{
        path: string;
        additions?: number;
        deletions?: number;
        binary?: boolean;
        status?: string;
        patch?: string;
      }>;
    }
  | {
      type: 'terminal';
      command: string;
      cwd?: string;
      status: 'blocked' | 'running' | 'success' | 'failed';
      stdout?: string;
      stderr?: string;
      exitCode?: number;
      policy?: 'disabled' | 'readOnly' | 'allowed';
    };

export type RunStatusDto = 'queued' | 'running' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';

export type ApprovalStatusDto = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface RuntimeManifestSnapshotDto {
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
}

export interface OrchestratorRunDto {
  id: string;
  requestRefId: string;
  userInstruction: string;
  status: RunStatusDto;
  contextRefs: ChatContextRefDto[];
  subAgentRunIds: string[];
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  finalAnswer?: string;
  reasoningStream?: string;
  boundFlowIds?: string[];
}

export interface SubAgentRunDto {
  id: string;
  orchestratorRunId: string;
  label: string;
  purpose: string;
  instruction: string;
  status: RunStatusDto;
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
}

export interface RunTraceEventDto {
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
}

export interface RunStatusSnapshotDto {
  now: string;
  activeOrchestratorRuns: OrchestratorRunDto[];
  activeSubAgentRuns: SubAgentRunDto[];
  recentCompletedOrchestratorRuns: OrchestratorRunDto[];
  recentCompletedSubAgentRuns: SubAgentRunDto[];
  recentFailedRuns: Array<OrchestratorRunDto | SubAgentRunDto>;
  tracesByRunId: Record<string, RunTraceEventDto[]>;
  manifestsById: Record<string, RuntimeManifestSnapshotDto>;
}

export interface ApprovalRequestDto {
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
}

export interface SessionSearchHitDto {
  kind: 'message' | 'run_output' | 'trace' | 'manifest_context';
  refId: string;
  sessionId: string;
  runId?: string;
  excerpt: string;
  source: string;
  createdAt: number;
}

export type ChatInboundCommand =
  | { kind: 'open_session';                channelId: string; userId: string }
  | { kind: 'search_session'; queryId: string; query: string; workspacePath?: string }
  | { kind: 'send_instruction';            channelId: string; content: string; authorId: string; exchangeId: string; executionId: string }
  | { kind: 'halt_execution';              channelId: string; executionId: string }
  | { kind: 'submit_adjustment';           adjustmentId: string; executionId: string; responderId: string; response: string }
  | { kind: 'parse_workflow_modification'; teamId: string; userId: string; text: string; stepContext: StepContextDto[] }
  | { kind: 'resolve_approval'; approvalId: string; approved: boolean }
  | { kind: 'cancel_run'; runId: string }
  | { kind: 'request_run_status' }
  | {
      kind: 'send_chat_prompt';
      teamId: string;
      userId: string;
      content: string;
      history: ChatHistoryMessageDto[];
      providerId?: string;
      model?: string;
      reasoningEffort?: ChatReasoningEffort;
      attachments?: ChatAttachmentDto[];
      contextRefs?: ChatContextRefDto[];
      workspacePath?: string;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    };

// ── Outbound (server → client) ────────────────────────────────────────────────

export type ChatOutboundEvent =
  | { kind: 'session_opened';                channelId: string }
  | { kind: 'instruction_accepted';          channelId: string; executionId: string }
  | { kind: 'agent_started';                 agentId: string }
  | { kind: 'text_delta';                    agentId: string; delta: string }
  | { kind: 'tool_called';                   agentId: string; toolName: string }
  | { kind: 'handoff_initiated';             fromAgentId: string; toAgentId: string }
  | { kind: 'adjustment_requested';          adjustmentId: string; executionId: string }
  | { kind: 'workflow_completed';            executionId: string; finalOutput: string }
  | { kind: 'adjustment_settled';            adjustmentId: string }
  | { kind: 'workflow_modification_proposed'; modification: WorkflowModification | null }
  | { kind: 'orchestrator_run_started'; run: OrchestratorRunDto }
  | { kind: 'orchestrator_run_updated'; run: OrchestratorRunDto }
  | { kind: 'sub_agent_run_started'; run: SubAgentRunDto }
  | { kind: 'sub_agent_run_updated'; run: SubAgentRunDto }
  | { kind: 'run_trace_event'; event: RunTraceEventDto }
  | { kind: 'run_status_snapshot'; snapshot: RunStatusSnapshotDto }
  | { kind: 'runtime_manifest_snapshot'; manifest: RuntimeManifestSnapshotDto }
  | { kind: 'session_search_results'; queryId: string; hits: SessionSearchHitDto[] }
  | { kind: 'approval_requested'; approval: ApprovalRequestDto }
  | { kind: 'approval_updated'; approval: ApprovalRequestDto }
  | { kind: 'chat_reply_started';            requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto; startedAt?: number }
  | { kind: 'chat_reasoning_delta';          delta: string; requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto }
  | { kind: 'chat_trace_event';              event: ChatTraceEventDto; requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto }
  | { kind: 'chat_reply_delta';              delta: string; requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto }
  | { kind: 'chat_reply';                    content: string; requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto; completedAt?: number }
  | { kind: 'chat_reply_error';              message: string; requestRef?: ChatRequestRefDto; taskRef?: ChatTaskRefDto }
  | { kind: 'error';                         code: string; message: string };

// ── Connection state ──────────────────────────────────────────────────────────

export type ChatConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'processor_unconfigured'
  | 'error'
  | 'closed';

// ── Message model (view) ──────────────────────────────────────────────────────

export type ChatMessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  agentId?: string;
  requestRef?: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
  streamState?: 'running' | 'completed' | 'failed';
  reasoningSummary?: string;
  traceEvents?: readonly ChatTraceEventDto[];
  startedAt?: number;
  completedAt?: number;
  timestamp: number;
}
