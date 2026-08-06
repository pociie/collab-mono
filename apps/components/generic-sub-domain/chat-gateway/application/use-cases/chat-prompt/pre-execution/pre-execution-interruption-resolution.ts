import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import {
  PromptRunPreExecutionInterruption,
  type PreExecutionInterruptionSnapshot,
} from '../../../../domain/prompt-run/index.js';
import {
  createPreExecutionInterruptionResolutionContext,
  type PreExecutionInterruptionResolutionContext,
  type PreExecutionInterruptionResolutionDependencies,
} from './pre-execution-interruption-resolution-collaborators.js';

export type {
  PreExecutionInterruptionNegotiationOpener,
  PreExecutionInterruptionReplyPublisher,
  PreExecutionInterruptionResolutionContext,
  PreExecutionInterruptionResolutionDependencies,
} from './pre-execution-interruption-resolution-collaborators.js';

export interface ResolvePreExecutionInterruptionInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly interruption: PreExecutionInterruptionSnapshot;
}

export interface ResolvePreExecutionInterruptionCommand
  extends ResolvePreExecutionInterruptionInput, PreExecutionInterruptionResolutionDependencies {}

export class PreExecutionInterruptionResolution {
  private constructor(private readonly context: PreExecutionInterruptionResolutionContext) {}

  static from(
    input: PreExecutionInterruptionResolutionDependencies,
  ): PreExecutionInterruptionResolution {
    return new PreExecutionInterruptionResolution(
      createPreExecutionInterruptionResolutionContext(input),
    );
  }

  resolve(input: ResolvePreExecutionInterruptionInput): void {
    const interruption = PromptRunPreExecutionInterruption.from(input.interruption);
    const handoffReviewRequest = interruption.handoffReviewRequest();
    const negotiationSession = handoffReviewRequest
      ? this.context.negotiationOpening.open({
          requestRef: input.requestRef,
          orchestratorRun: input.orchestratorRun,
          subAgentRun: input.subAgentRun,
          handoffReviewRequest,
        })
      : undefined;

    if (negotiationSession) {
      try {
        this.context.runs.retainShadowModeBinding?.({
          orchestratorRunId: input.orchestratorRun.id,
          reason: 'handoff_review',
        });
      } catch {
        // A private shadow binding must never suppress the effective handoff workflow.
      }
    }

    const completedAt = this.context.now();
    const runImpact = interruption.runImpact({
      subAgentRunId: input.subAgentRun.id,
      completedAt,
      ...(negotiationSession ? { negotiationSessionId: negotiationSession.id } : {}),
    });
    this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      runImpact.subAgentPatch,
    );

    this.context.runs.emitRunTrace(this.context.client, runImpact.runTrace);

    this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      runImpact.orchestratorPatch,
    );

    this.context.replyDelivery.publish({
      replyDelivery: runImpact.replyDelivery,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
  }
}

export function resolvePreExecutionInterruption(
  input: ResolvePreExecutionInterruptionCommand,
): void {
  PreExecutionInterruptionResolution.from({
    client: input.client,
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    now: input.now,
    replyDelivery: input.replyDelivery,
    negotiationOpening: input.negotiationOpening,
  }).resolve(input);
}
