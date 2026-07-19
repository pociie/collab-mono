import type {
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import type {
  McpDescriptorApprovalCache,
} from '../../../ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type {
  WorkspaceApprovalConclusionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  WorkspaceEditApplier,
} from '../../../ports/outbound/workspace/workspace-edit-applier.js';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';
import {
  friendlyAIErrorMessage,
  WorkspaceEditApprovalDecision,
  WorkspaceEditApprovalExecutionTarget,
} from '../../../../domain/prompt-run/index.js';
import {
  applyWorkspaceApprovalConclusion,
  type ApprovalWorkflowClientPort,
  type ApprovalWorkflowRunPort,
} from '../conclusion/workspace-approval-conclusion-application.js';

export class WorkspaceApprovalWorkflowService {
  constructor(
    private readonly mcpDescriptorApprovalCache: McpDescriptorApprovalCache,
    private readonly clientPublisher: WorkspaceApprovalConclusionPublisher,
    private readonly workspaceEditApplier: WorkspaceEditApplier,
  ) {}

  reject<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    approval: WorkspaceEditApprovalRequest,
    pending: PendingWorkspaceEditApproval,
    runs: ApprovalWorkflowRunPort<Client>,
  ): void {
    const decision = WorkspaceEditApprovalDecision.forRequest({ requestRef: pending.requestRef });
    const conclusion = decision.denyExecution();
    const subAgentRun = runs.getSubAgentRun(approval.subAgentRunId);
    const orchestratorRun = runs.getOrchestratorRun(approval.orchestratorRunId);
    applyWorkspaceApprovalConclusion(client, conclusion, {
      pending,
      runs,
      clientPublisher: this.clientPublisher,
      subAgentRun,
      orchestratorRun,
      publishReplyDeltas: false,
    });
  }

  async accept<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    pending: PendingWorkspaceEditApproval,
    runs: ApprovalWorkflowRunPort<Client>,
  ): Promise<void> {
    const approval = pending.approval;
    const decision = WorkspaceEditApprovalDecision.forRequest({ requestRef: pending.requestRef });
    const subAgentRun = runs.getSubAgentRun(approval.subAgentRunId);
    const orchestratorRun = runs.getOrchestratorRun(approval.orchestratorRunId);
    const executionTarget = WorkspaceEditApprovalExecutionTarget.from({
      orchestratorRun,
      subAgentRun,
    });
    const readyTarget = executionTarget.readyTarget();
    if (!readyTarget) {
      const partialTarget = executionTarget.partialTarget();
      applyWorkspaceApprovalConclusion(client, decision.cannotResumeApprovedEdit(), {
        pending,
        runs,
        clientPublisher: this.clientPublisher,
        subAgentRun: partialTarget.subAgentRun,
        orchestratorRun: partialTarget.orchestratorRun,
        publishReplyDeltas: false,
      });
      return;
    }
    if (runs.isCancelled(readyTarget.orchestratorRun, readyTarget.subAgentRun)) {
      return;
    }
    if (pending.mcpDescriptorApprovalPins?.length) {
      await this.mcpDescriptorApprovalCache.write({
        workspacePath: pending.workspacePath,
        userId: pending.userId ?? '',
        teamId: pending.teamId ?? '',
        pins: pending.mcpDescriptorApprovalPins,
      });
    }
    applyWorkspaceApprovalConclusion(client, decision.resumeApprovedEdit(pending.plan), {
      pending,
      runs,
      clientPublisher: this.clientPublisher,
      subAgentRun: readyTarget.subAgentRun,
      orchestratorRun: readyTarget.orchestratorRun,
      publishReplyDeltas: false,
    });

    try {
      const applied = await this.workspaceEditApplier.applyPlan(
        pending.workspacePath,
        pending.plan,
      );
      const diff = await this.workspaceEditApplier.summarizeDiff(pending.workspacePath, applied.relativePaths);
      applyWorkspaceApprovalConclusion(client, decision.completeAppliedEdit({
        plan: pending.plan,
        relativePaths: applied.relativePaths,
        diff,
      }), {
        pending,
        runs,
        clientPublisher: this.clientPublisher,
        subAgentRun: readyTarget.subAgentRun,
        orchestratorRun: readyTarget.orchestratorRun,
        publishReplyDeltas: true,
      });
    } catch (err) {
      const message = friendlyAIErrorMessage(err);
      applyWorkspaceApprovalConclusion(client, decision.failAppliedEdit(message), {
        pending,
        runs,
        clientPublisher: this.clientPublisher,
        subAgentRun: readyTarget.subAgentRun,
        orchestratorRun: readyTarget.orchestratorRun,
        publishReplyDeltas: false,
      });
    }
  }
}
