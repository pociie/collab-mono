import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type { ChatRunClientPort } from '../../../ports/client/chat-client-port.js';
import type { RunCancellationPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  CancelPromptRunRequest,
  CancelPromptRun,
} from '../../../ports/inbound/prompt-run-cancellation-use-case-ports.js';
import type { WorkspaceEditApprovalRequest } from '../../../../domain/prompt-run/index.js';
import {
  PROMPT_RUN_USER_CANCELLATION_MESSAGE,
  PromptRunCancellationReply,
  PromptRunCancellationRequest,
  PromptRun,
} from '../../../../domain/prompt-run/index.js';
import type { PromptRunCancellationSessionRegistry } from '../../../ports/outbound/run/prompt-run-cancellation-session-registry.js';

export interface RunCancellationRuns {
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  getSubAgentRun(id: string): SubAgentRun | undefined;
  markCancelled(id: string): void;
  updateOrchestratorRun(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun;
  updateSubAgentRun(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun;
}

export interface RunCancellationApprovals {
  cancelWorkspaceApprovalsForRun(input: {
    runId: string;
    resolvedAt: number;
  }): readonly WorkspaceEditApprovalRequest[];
}

export interface RunCancellationPromptRefs {
  requestRefById(requestId: string): PromptRunRequestRef | undefined;
  taskRefByRequestId(requestId: string): PromptRunTaskRef | undefined;
}

export interface RunCancellationClock {
  now(): number;
}

const systemRunCancellationClock: RunCancellationClock = {
  now: Date.now,
};

export class RunCancellationWorkflowService implements CancelPromptRun {
  constructor(
    private readonly runs: RunCancellationRuns,
    private readonly approvals: RunCancellationApprovals,
    private readonly chatPrompts: RunCancellationPromptRefs,
    private readonly clientPublisher: RunCancellationPublisher,
    private readonly cancellationSessions: PromptRunCancellationSessionRegistry,
    private readonly clock: RunCancellationClock = systemRunCancellationClock,
  ) {}

  cancel(client: ChatRunClientPort, request: CancelPromptRunRequest): void {
    const cancellationRequest = PromptRunCancellationRequest.from(request);
    const requestedRunId = cancellationRequest.requestedRunId();
    if (!requestedRunId) return;

    const orchestratorRun = this.runs.getOrchestratorRun(requestedRunId);
    const subAgentRun = this.runs.getSubAgentRun(requestedRunId);
    const target = cancellationRequest.cancellationTarget({
      orchestratorRun,
      subAgentRun,
    });
    if (!target) return;

    const now = this.clock.now();
    const cancellation = PromptRun.fromOrchestrator(
      target.orchestratorRun?.id ?? target.subAgentRun?.orchestratorRunId ?? target.runId,
    ).cancel({
      orchestratorRun: target.orchestratorRun,
      subAgentRun: target.subAgentRun,
      childSubAgentRuns: target.orchestratorRun?.subAgentRunIds.map(id =>
        this.runs.getSubAgentRun(id),
      ),
      parentOrchestratorRun: target.subAgentRun
        ? this.runs.getOrchestratorRun(target.subAgentRun.orchestratorRunId)
        : undefined,
      cancelledAt: now,
    });

    for (const transition of cancellation.orchestrators) {
      this.runs.markCancelled(transition.run.id);
      this.runs.updateOrchestratorRun(client, transition.run, transition.patch);
    }

    for (const transition of cancellation.subAgents) {
      this.runs.markCancelled(transition.run.id);
      this.runs.updateSubAgentRun(client, transition.run, transition.patch);
    }

    for (const approval of this.approvals.cancelWorkspaceApprovalsForRun({
      runId: target.runId,
      resolvedAt: now,
    })) {
      this.clientPublisher.approvalUpdated(client, approval);
    }

    const activeOrchestratorRunId =
      target.orchestratorRun?.id ?? target.subAgentRun?.orchestratorRunId ?? target.runId;
    try {
      this.cancellationSessions.cancel(activeOrchestratorRunId);
    } catch {
      // Session cleanup must not suppress the user's cancellation reply.
    }

    const replyRequestRefId = PromptRunCancellationReply.from(
      cancellation.replyError,
    ).requestRefId();
    if (!replyRequestRefId) return;

    const requestRef = this.chatPrompts.requestRefById(replyRequestRefId);
    const taskRef = this.chatPrompts.taskRefByRequestId(replyRequestRefId);
    this.clientPublisher.replyError(client, {
      message: PROMPT_RUN_USER_CANCELLATION_MESSAGE,
      requestRef: requestRef!,
      taskRef,
    });
  }
}
