import type {
  CoordinationRequest,
} from '../../coordination/index.js';
import type {
  WorkflowModification,
} from '../../workflow-modification/index.js';
import type {
  RunStatusSnapshot,
} from '../reply/run-status-snapshot.js';
import type {
  WorkspaceEditApprovalRequest,
} from '../workspace-edit/workspace-edit-approval-request-types.js';

export type ChatRenderableComponentKind =
  | 'chat-run-status-card'
  | 'chat-trace-timeline'
  | 'chat-approval-card'
  | 'chat-coordination-card'
  | 'workflow-modification-proposal-card';

export type ChatComponentSettingsSource =
  | 'web-preset'
  | 'observer-local'
  | 'gateway-default';

export interface ChatComponentSettingsScope {
  readonly source: ChatComponentSettingsSource;
  readonly scopeId?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: string;
}

export interface ChatRenderableComponentDescriptor {
  readonly id: string;
  readonly kind: ChatRenderableComponentKind;
  readonly endpoint: string;
  readonly title: string;
  readonly summary: string;
  readonly revision: string;
  readonly settingsScope: ChatComponentSettingsScope;
}

export interface ChatRenderableComponentDescriptorOptions {
  readonly basePath?: string;
  readonly settingsScope?: ChatComponentSettingsScope;
}

const DEFAULT_BASE_PATH = '/chat.rsc';
const DEFAULT_SETTINGS_SCOPE: ChatComponentSettingsScope = {
  source: 'gateway-default',
};

export function createChatComponentEndpoint(
  basePath: string,
  params: Readonly<Record<string, string | number | boolean | undefined>>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function runStatusComponentDescriptor(
  snapshot: RunStatusSnapshot,
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  const activeCount = snapshot.activeOrchestratorRuns.length + snapshot.activeSubAgentRuns.length;
  const completedCount = snapshot.recentCompletedOrchestratorRuns.length + snapshot.recentCompletedSubAgentRuns.length;
  const blockerCount = snapshot.pendingApprovals.length + snapshot.activeCoordinations.length;
  const status = activeCount > 0 ? 'running' : blockerCount > 0 ? 'waiting' : 'idle';

  return {
    id: 'chat-run-status-card:run-status',
    kind: 'chat-run-status-card',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'run-status',
      status,
      active: activeCount,
      completed: completedCount,
      failed: snapshot.recentFailedRuns.length,
      approvals: snapshot.pendingApprovals.length,
      coordinations: snapshot.activeCoordinations.length,
      updatedAt: snapshot.now,
    }),
    title: 'Run status',
    summary: `${activeCount} active, ${blockerCount} waiting`,
    revision: revisionFromDate(snapshot.now),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

export function traceTimelineComponentDescriptor(
  snapshot: RunStatusSnapshot,
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  const traces = Object.values(snapshot.tracesByRunId).flat();
  const latestTrace = [...traces].sort((left, right) => right.ts - left.ts)[0];

  return {
    id: 'chat-trace-timeline:run-status',
    kind: 'chat-trace-timeline',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'trace-timeline',
      traceCount: traces.length,
      latestStatus: latestTrace?.status,
      latestType: latestTrace?.type,
      latestSummary: latestTrace?.summary,
      updatedAt: snapshot.now,
    }),
    title: 'Trace timeline',
    summary: latestTrace?.summary ?? `${traces.length} trace events`,
    revision: revisionFromDate(snapshot.now),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

export function approvalComponentDescriptor(
  approval: WorkspaceEditApprovalRequest,
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  return {
    id: `chat-approval-card:${approval.id}`,
    kind: 'chat-approval-card',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'approval',
      approvalId: approval.id,
      status: approval.status,
      title: approval.title,
      summary: approval.summary,
      action: approval.action,
      files: approval.files?.length ?? 0,
      updatedAt: approval.resolvedAt ?? approval.requestedAt,
    }),
    title: approval.title,
    summary: approval.summary,
    revision: String(approval.resolvedAt ?? approval.requestedAt),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

export function coordinationComponentDescriptor(
  coordination: CoordinationRequest,
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  return {
    id: `chat-coordination-card:${coordination.id}`,
    kind: 'chat-coordination-card',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'coordination',
      coordinationId: coordination.id,
      kind: coordination.kind,
      status: coordination.status,
      title: coordination.title,
      summary: coordination.summary,
      action: coordination.recommendedAction,
      responses: coordination.responses?.length ?? 0,
      updatedAt: coordination.resolvedAt ?? coordination.updatedAt,
    }),
    title: coordination.title,
    summary: coordination.summary,
    revision: String(coordination.resolvedAt ?? coordination.updatedAt),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

export function workflowModificationComponentDescriptor(
  modification: WorkflowModification,
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  const summary = workflowModificationSummary(modification);

  return {
    id: 'workflow-modification-proposal-card:active',
    kind: 'workflow-modification-proposal-card',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'workflow-modification',
      kind: modification.kind,
      summary,
      updatedAt: Date.now(),
    }),
    title: 'Workflow modification',
    summary,
    revision: String(Date.now()),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

export function removedWorkflowModificationComponentDescriptor(
  options: ChatRenderableComponentDescriptorOptions = {},
): ChatRenderableComponentDescriptor {
  return {
    id: 'workflow-modification-proposal-card:active',
    kind: 'workflow-modification-proposal-card',
    endpoint: createChatComponentEndpoint(options.basePath ?? DEFAULT_BASE_PATH, {
      view: 'workflow-modification',
      summary: 'No active workflow modification proposal',
      updatedAt: Date.now(),
    }),
    title: 'Workflow modification',
    summary: 'No active workflow modification proposal',
    revision: String(Date.now()),
    settingsScope: options.settingsScope ?? DEFAULT_SETTINGS_SCOPE,
  };
}

function revisionFromDate(value: string): string {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? String(parsed) : value;
}

function workflowModificationSummary(modification: WorkflowModification): string {
  switch (modification.kind) {
    case 'reorder':
      return `Move ${modification.goalId} to index ${modification.newIndex}`;
    case 'set_parallel':
      return `Run ${modification.goalId1} and ${modification.goalId2} in parallel`;
    case 'unset_parallel':
      return `Remove parallel execution from ${modification.goalId}`;
    case 'toggle_approval':
      return `${modification.requiresApproval ? 'Require' : 'Skip'} approval for ${modification.goalId}`;
    case 'change_agent':
      return `Assign ${modification.goalId} to ${modification.newAgentId}`;
    case 'append_instruction':
      return `Append instruction to ${modification.goalId}`;
    case 'change_model':
      return `Use ${modification.provider ? `${modification.provider}/` : ''}${modification.model} for ${modification.goalId}`;
    case 'remove_step':
      return `Remove ${modification.goalId}`;
    default:
      return 'Workflow modification proposal';
  }
}
