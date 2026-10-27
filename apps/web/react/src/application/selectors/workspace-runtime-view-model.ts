import type {
  ApprovalRequestDto,
  CoordinationRequestDto,
  OrchestratorRunDto,
  RunStatusDto,
  SubAgentRunDto,
} from '../../lib/chat-client/chat-session-contract.js';

function isRuntimeActiveStatus(status: RunStatusDto): boolean {
  return status === 'queued'
    || status === 'running'
    || status === 'waiting_context'
    || status === 'waiting_approval';
}

export interface WorkspaceRuntimeSummaryInput {
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  approvalRequests: Record<string, ApprovalRequestDto>;
  coordinationRequests: Record<string, CoordinationRequestDto>;
}

export interface WorkspaceRuntimeSummary {
  activeOrchestrators: OrchestratorRunDto[];
  activeSubAgents: SubAgentRunDto[];
  pendingApprovals: ApprovalRequestDto[];
  pendingCoordinations: CoordinationRequestDto[];
  activeRunCount: number;
  pendingApprovalCount: number;
  pendingCoordinationCount: number;
  visibleCount: number;
}

export function workspaceRuntimeSummary(
  input: WorkspaceRuntimeSummaryInput,
): WorkspaceRuntimeSummary {
  const activeOrchestrators = Object.values(input.orchestratorRuns)
    .filter(run => isRuntimeActiveStatus(run.status))
    .sort((a, b) => b.createdAt - a.createdAt);
  const activeSubAgents = Object.values(input.subAgentRuns)
    .filter(run => isRuntimeActiveStatus(run.status))
    .sort((a, b) => b.createdAt - a.createdAt);
  const pendingApprovals = Object.values(input.approvalRequests)
    .filter(approval => approval.status === 'pending')
    .sort((a, b) => b.requestedAt - a.requestedAt);
  const pendingCoordinations = Object.values(input.coordinationRequests)
    .filter(coordination => coordination.status === 'open')
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const activeRunCount = activeOrchestrators.length + activeSubAgents.length;
  const pendingApprovalCount = pendingApprovals.length;
  const pendingCoordinationCount = pendingCoordinations.length;

  return {
    activeOrchestrators,
    activeSubAgents,
    pendingApprovals,
    pendingCoordinations,
    activeRunCount,
    pendingApprovalCount,
    pendingCoordinationCount,
    visibleCount: activeRunCount + pendingApprovalCount + pendingCoordinationCount,
  };
}
