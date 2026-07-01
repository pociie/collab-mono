import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationExecutionConclusion,
  ContextEvidenceContinuationCommand,
} from '../../../../domain/coordination/index.js';
import {
  CoordinationReplyPublication,
  CoordinationRunApplicationPlan,
  CoordinationResolutionSettlementPlan,
  type CoordinationReplyDelivery,
  type CoordinationResolutionImpact,
  type CoordinationRunApplications,
  type CoordinationTraceProjection,
} from '../../../../domain/coordination/index.js';
import type {
  NegotiationResolutionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';

export interface NegotiationWorkflowClientPort extends ChatPromptClientPort {}

export interface NegotiationWorkflowRunPort<Client extends NegotiationWorkflowClientPort> {
  getSubAgentRun(id: string): SubAgentRun | undefined;
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  markCancelled(runId: string): void;
  updateSubAgentRun(client: Client, run: SubAgentRun, patch: SubAgentRunPatch): SubAgentRun;
  updateOrchestratorRun(client: Client, run: OrchestratorRun, patch: OrchestratorRunPatch): OrchestratorRun;
  emitRunTrace(client: Client, event: RunTraceEventDraft): RunTraceEvent;
}

export interface NegotiationResolutionWorkflowResult {
  readonly continuationCommand?: ContextEvidenceContinuationCommand;
}

export interface CoordinationResolutionSettlementContext<Client extends NegotiationWorkflowClientPort> {
  readonly client: Client;
  readonly publisher: NegotiationResolutionPublisher;
  readonly taskRef?: PromptRunTaskRef;
  readonly runs: NegotiationWorkflowRunPort<Client>;
  readonly orchestratorRun?: OrchestratorRun;
  readonly subAgentRuns: readonly SubAgentRun[];
  readonly now: number;
}

export function settleCoordinationResolution<Client extends NegotiationWorkflowClientPort>(
  ctx: CoordinationResolutionSettlementContext<Client>,
  conclusion: CoordinationExecutionConclusion,
): NegotiationResolutionWorkflowResult {
  const settlement = CoordinationResolutionSettlementPlan.from(conclusion);
  return applyCoordinationResolutionImpact(ctx, settlement.resolutionImpact({ completedAt: ctx.now }));
}

function applyCoordinationResolutionImpact<Client extends NegotiationWorkflowClientPort>(
  ctx: CoordinationResolutionSettlementContext<Client>,
  impact: CoordinationResolutionImpact,
): NegotiationResolutionWorkflowResult {
  for (const trace of impact.runTraceIntents) applyTrace(ctx, trace);
  applyRunTransition(ctx, impact.runApplications);
  publishReply(ctx, impact.replyDelivery);
  return impact.result;
}

function applyTrace<Client extends NegotiationWorkflowClientPort>(
  ctx: CoordinationResolutionSettlementContext<Client>,
  trace: CoordinationTraceProjection,
): void {
  ctx.runs.emitRunTrace(ctx.client, {
    runId: trace.runId,
    runKind: trace.runKind,
    type: trace.type,
    status: trace.status,
    summary: trace.summary,
    detail: trace.detail,
  });
}

function applyRunTransition<Client extends NegotiationWorkflowClientPort>(
  ctx: CoordinationResolutionSettlementContext<Client>,
  applications: CoordinationRunApplications,
): void {
  for (const runId of applications.cancelledRunIds) {
    ctx.runs.markCancelled(runId);
  }
  for (const application of applications.subAgentPatches) {
    const run = ctx.subAgentRuns.find(candidate => candidate.id === application.runId);
    if (!run) continue;
    ctx.runs.updateSubAgentRun(ctx.client, run, application.patch);
  }
  const orchestratorPatch = CoordinationRunApplicationPlan
    .from(applications)
    .orchestratorPatch();
  if (!orchestratorPatch) return;
  if (
    !ctx.orchestratorRun ||
    ctx.orchestratorRun.id !== orchestratorPatch.runId
  ) return;
  ctx.runs.updateOrchestratorRun(
    ctx.client,
    ctx.orchestratorRun,
    orchestratorPatch.patch,
  );
}

function publishReply<Client extends NegotiationWorkflowClientPort>(
  ctx: CoordinationResolutionSettlementContext<Client>,
  reply: CoordinationReplyDelivery,
): void {
  const publication = CoordinationReplyPublication.from(reply);
  const error = publication.error();
  if (error) {
    ctx.publisher.replyError(ctx.client, {
      message: error.message,
      requestRef: error.requestRef,
      taskRef: ctx.taskRef,
    });
    return;
  }
  const completion = publication.completion();
  if (!completion) return;
  ctx.publisher.replyCompleted(ctx.client, {
    content: completion.content,
    requestRef: completion.requestRef,
    taskRef: ctx.taskRef,
    completedAt: completion.completedAt,
  });
}
