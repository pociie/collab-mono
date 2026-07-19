import type {
  RunTraceEvent,
  RunTraceEventDraft,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ApprovalWorkflowClientPort,
  ApprovalWorkflowRunPort,
} from '../conclusion/workspace-approval-conclusion-application.js';
import type {
  WorkspaceApprovalResolutionApplier,
} from '../resolution/workspace-approval-resolution-workflow.service.js';
import type {
  WorkspaceApprovalResolutionRequester,
} from '../../../ports/outbound/approval/workspace-approval-resolution-requester.js';
import type {
  OrchestratorRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunCancellationExecutionStep,
} from '../../../../domain/prompt-run/index.js';
import type {
  ResolveWorkspaceApproval,
  WorkspaceApprovalResolutionRequest,
} from '../../../ports/inbound/workspace-approval-use-case-ports.js';

export interface WorkspaceApprovalRuns {
  getSubAgentRun(id: string): SubAgentRun | undefined;
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  isCancelled(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): boolean;
  cancellationStep(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): PromptRunCancellationExecutionStep;
  updateSubAgentRun(
    client: ApprovalWorkflowClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun;
  updateOrchestratorRun(
    client: ApprovalWorkflowClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun;
  emitRunTrace(
    client: ApprovalWorkflowClientPort,
    event: RunTraceEventDraft,
  ): RunTraceEvent;
  emitConsensusTrace(client: ApprovalWorkflowClientPort, orchestratorRun: OrchestratorRun): void;
}

export interface WorkspaceApprovalDecisionClock {
  now(): number;
}

const systemWorkspaceApprovalDecisionClock: WorkspaceApprovalDecisionClock = {
  now: () => Date.now(),
};

export class WorkspaceApprovalDecisionWorkflowService implements ResolveWorkspaceApproval {
  constructor(
    private readonly resolutionRequester: WorkspaceApprovalResolutionRequester,
    private readonly resolution: WorkspaceApprovalResolutionApplier,
    private readonly runs: WorkspaceApprovalRuns,
    private readonly clock: WorkspaceApprovalDecisionClock = systemWorkspaceApprovalDecisionClock,
  ) {}

  async resolve<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    request: WorkspaceApprovalResolutionRequest,
  ): Promise<void> {
    const resolution = await this.resolutionRequester.resolve({
      approvalId: request.approvalId,
      approved: request.approved,
      resolvedAt: this.clock.now(),
    });
    await this.resolution.apply(client, resolution, this.runApplications());
  }

  private runApplications<Client extends ApprovalWorkflowClientPort>(): ApprovalWorkflowRunPort<Client> {
    return {
      getSubAgentRun: id => this.runs.getSubAgentRun(id),
      getOrchestratorRun: id => this.runs.getOrchestratorRun(id),
      isCancelled: (...runs) => this.runs.isCancelled(...runs),
      cancellationStep: (...runs) => this.runs.cancellationStep(...runs),
      updateSubAgentRun: (client, run, patch) => this.runs.updateSubAgentRun(client, run, patch),
      updateOrchestratorRun: (client, run, patch) => this.runs.updateOrchestratorRun(client, run, patch),
      emitRunTrace: (client, event) => this.runs.emitRunTrace(client, event),
      emitConsensusTrace: (client, run) => {
        this.runs.emitConsensusTrace(client, run);
      },
    };
  }
}
