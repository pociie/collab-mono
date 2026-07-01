import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunTraceEvent,
  RunTraceEventDraft,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceApprovalConclusionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  OrchestratorRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalConclusionSettlement,
  type WorkspaceEditApprovalConclusion,
  type WorkspaceEditApprovalConclusionImpact,
  type WorkspaceEditApprovalClientDelivery,
  type WorkspaceEditApprovalRunPatches,
  type PromptRunCancellationExecutionStep,
} from '../../../../domain/prompt-run/index.js';

export interface ApprovalWorkflowClientPort extends ChatPromptClientPort {}

export interface ApprovalWorkflowRunPort<Client extends ApprovalWorkflowClientPort> {
  getSubAgentRun(id: string): SubAgentRun | undefined;
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  isCancelled(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): boolean;
  cancellationStep(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): PromptRunCancellationExecutionStep;
  updateSubAgentRun(
    client: Client,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun;
  updateOrchestratorRun(
    client: Client,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun;
  emitRunTrace(client: Client, event: RunTraceEventDraft): RunTraceEvent;
  emitConsensusTrace(client: Client, orchestratorRun: OrchestratorRun): void;
}

export interface ApprovalWorkflowClock {
  now(): number;
}

const systemApprovalWorkflowClock: ApprovalWorkflowClock = {
  now: () => Date.now(),
};

export interface ApplyWorkspaceApprovalConclusionInput<Client extends ApprovalWorkflowClientPort> {
  readonly pending: PendingWorkspaceEditApproval;
  readonly runs: ApprovalWorkflowRunPort<Client>;
  readonly clientPublisher: WorkspaceApprovalConclusionPublisher;
  readonly subAgentRun?: SubAgentRun;
  readonly orchestratorRun?: OrchestratorRun;
  readonly publishReplyDeltas: boolean;
  readonly clock?: ApprovalWorkflowClock;
}

function applyRunTransition<Client extends ApprovalWorkflowClientPort>(
  client: Client,
  patches: WorkspaceEditApprovalRunPatches,
  input: {
    readonly runs: ApprovalWorkflowRunPort<Client>;
    readonly subAgentRun?: SubAgentRun;
    readonly orchestratorRun?: OrchestratorRun;
  },
): void {
  if (patches.subAgent && input.subAgentRun) {
    input.runs.updateSubAgentRun(client, input.subAgentRun, patches.subAgent);
  }
  if (patches.orchestrator && input.orchestratorRun) {
    input.runs.updateOrchestratorRun(client, input.orchestratorRun, patches.orchestrator);
  }
}

function publishClientDelivery<Client extends ApprovalWorkflowClientPort>(
  client: Client,
  delivery: WorkspaceEditApprovalClientDelivery,
  input: ApplyWorkspaceApprovalConclusionInput<Client>,
): void {
  for (const event of delivery.traceEvents) {
    input.clientPublisher.traceEvent(client, {
      event,
      requestRef: input.pending.requestRef,
      taskRef: input.pending.taskRef,
    });
  }
  if (delivery.errorMessage) {
    input.clientPublisher.replyError(client, {
      message: delivery.errorMessage,
      requestRef: input.pending.requestRef,
      taskRef: input.pending.taskRef,
    });
    return;
  }
  for (const delta of delivery.replyDeltas) {
    input.clientPublisher.replyDelta(client, {
      delta,
      requestRef: input.pending.requestRef,
      taskRef: input.pending.taskRef,
    });
  }
  if (delivery.consensusTraceRequested && input.orchestratorRun) {
    input.runs.emitConsensusTrace(client, input.orchestratorRun);
  }
  if (delivery.completion) {
    input.clientPublisher.replyCompleted(client, {
      ...delivery.completion,
      requestRef: input.pending.requestRef,
      taskRef: input.pending.taskRef,
    });
  }
}

function applyConclusionImpact<Client extends ApprovalWorkflowClientPort>(
  client: Client,
  impact: WorkspaceEditApprovalConclusionImpact,
  input: ApplyWorkspaceApprovalConclusionInput<Client>,
): void {
  applyRunTransition(client, impact.runPatches, input);
  for (const trace of impact.runTraceIntents) {
    input.runs.emitRunTrace(client, trace);
  }
  publishClientDelivery(client, impact.clientDelivery, input);
}

export function applyWorkspaceApprovalConclusion<Client extends ApprovalWorkflowClientPort>(
  client: Client,
  conclusion: WorkspaceEditApprovalConclusion,
  input: ApplyWorkspaceApprovalConclusionInput<Client>,
): void {
  const now = (input.clock ?? systemApprovalWorkflowClock).now();
  const settlement = WorkspaceEditApprovalConclusionSettlement.from(conclusion);
  applyConclusionImpact(client, settlement.conclusionImpact({
    completedAt: now,
    publishReplyDeltas: input.publishReplyDeltas,
    subAgentRunId: input.subAgentRun?.id,
  }), input);
}
