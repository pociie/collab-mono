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
import type {
  ContextRequiredInstructionContext,
  ContextRequiredResponse,
} from '../../../ports/outbound/hitl/context-required-workflow.js';
import type { PreExecutionInterruptionResolutionResult } from './prompt-run-pre-execution-interruption-response-collaborators.js';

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
  readonly instructionContext?: ContextRequiredInstructionContext;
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

  async resolve(
    input: ResolvePreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult> {
    const interruption = PromptRunPreExecutionInterruption.from(input.interruption);
    if (input.interruption.kind === 'request_context') {
      return await this.resolveContextRequired(input, interruption);
    }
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
    return { kind: 'settled' };
  }

  private async resolveContextRequired(
    input: ResolvePreExecutionInterruptionInput,
    interruption: PromptRunPreExecutionInterruption,
  ): Promise<PreExecutionInterruptionResolutionResult> {
    if (!this.context.contextRequiredWorkflow || !this.context.clientPublisher.contextRequired) {
      throw new Error('Context-required HITL is not configured for this response path.');
    }
    const confidence = confidenceDetail(input.interruption.detail);
    const connectionId = connectionIdFor(this.context.client);
    const suspension = await this.context.contextRequiredWorkflow.open({
      connectionId,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      score: confidence.score,
      threshold: confidence.threshold,
      missingContext: confidence.missingContext,
      risks: confidence.risks,
      userRequest: input.requestRef.excerpt,
      instructionContext: input.instructionContext,
    });
    const presentedAt = this.context.now();
    const impact = interruption.runImpact({
      subAgentRunId: input.subAgentRun.id,
      completedAt: presentedAt,
      contextRequestId: suspension.request.id,
    });
    this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      impact.subAgentPatch,
    );
    this.context.runs.emitRunTrace(this.context.client, impact.runTrace);
    this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      impact.orchestratorPatch,
    );
    this.context.clientPublisher.contextRequired(this.context.client, suspension.request);

    const response = await suspension.response;
    if (response.disposition === 'provided') {
      const resumedAt = this.context.now();
      this.context.runs.updateSubAgentRun(this.context.client, input.subAgentRun, {
        status: 'completed',
        completedAt: resumedAt,
        output: {
          kind: 'text',
          summary: '사용자 컨텍스트를 받아 원 실행 소유자의 재평가를 요청했습니다.',
          content: '사용자 응답은 런타임 전용 컨텍스트로 전달되었습니다.',
          data: { contextRequestId: suspension.request.id },
        },
      });
      this.context.runs.updateOrchestratorRun(this.context.client, input.orchestratorRun, {
        status: 'running',
        finalAnswer: '',
      });
      this.context.runs.emitRunTrace(this.context.client, {
        runId: input.subAgentRun.id,
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: 'HITL 컨텍스트 응답을 수신해 실행 전 재평가를 시작합니다.',
        detail: {
          contextRequestId: suspension.request.id,
          disposition: response.disposition,
          resumeTarget: suspension.request.resumeTarget,
          authorityEffect: 'none',
        },
      });
      return {
        kind: 'context_provided',
        contextRequestId: suspension.request.id,
        response,
      };
    }

    this.settleUnansweredContext(input, interruption, response);
    return { kind: 'settled' };
  }

  private settleUnansweredContext(
    input: ResolvePreExecutionInterruptionInput,
    interruption: PromptRunPreExecutionInterruption,
    response: ContextRequiredResponse,
  ): void {
    const completedAt = this.context.now();
    const message =
      response.disposition === 'decline'
        ? '사용자가 컨텍스트 제공을 거절하여 모델 실행을 종료했습니다.'
        : response.disposition === 'insufficient_information'
          ? '현재 제공 가능한 정보가 충분하지 않아 모델 실행을 보류했습니다.'
          : '사용자가 컨텍스트 제공을 연기하여 모델 실행을 보류했습니다.';
    this.context.runs.updateSubAgentRun(this.context.client, input.subAgentRun, {
      status: 'completed',
      completedAt,
      output: { kind: 'text', summary: message, content: message },
    });
    this.context.runs.updateOrchestratorRun(this.context.client, input.orchestratorRun, {
      status: 'completed',
      completedAt,
      finalAnswer: message,
    });
    this.context.runs.emitRunTrace(
      this.context.client,
      interruption.runTrace({
        runId: input.subAgentRun.id,
      }),
    );
    this.context.replyDelivery.publish({
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      replyDelivery: {
        chunks: [message],
        completion: { content: message, completedAt },
      },
    });
  }
}

export function resolvePreExecutionInterruption(
  input: ResolvePreExecutionInterruptionCommand,
): Promise<PreExecutionInterruptionResolutionResult> {
  return PreExecutionInterruptionResolution.from({
    client: input.client,
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    contextRequiredWorkflow: input.contextRequiredWorkflow,
    now: input.now,
    replyDelivery: input.replyDelivery,
    negotiationOpening: input.negotiationOpening,
  }).resolve(input);
}

function confidenceDetail(detail: unknown): {
  readonly score: number;
  readonly threshold: number;
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
} {
  const value =
    detail && typeof detail === 'object'
      ? (detail as { confidence?: unknown }).confidence
      : undefined;
  const confidence = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    score: typeof confidence['score'] === 'number' ? confidence['score'] : 0,
    threshold: typeof confidence['threshold'] === 'number' ? confidence['threshold'] : 1,
    missingContext: stringArray(confidence['missingContext']),
    risks: stringArray(confidence['risks']),
  };
}

function stringArray(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    : [];
}

function connectionIdFor(client: unknown): string {
  const id =
    client && typeof client === 'object' ? (client as { readonly id?: unknown }).id : undefined;
  if (typeof id !== 'string' || !id) {
    throw new Error('A live socket connection is required for context-required HITL.');
  }
  return id;
}
