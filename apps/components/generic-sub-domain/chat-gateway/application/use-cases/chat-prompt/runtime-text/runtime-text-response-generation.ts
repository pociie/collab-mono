import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { consumeUnifiedRuntimeTextStream } from './unified-runtime-text-stream.js';
import type { RuntimeTextResponseGenerationInput } from './runtime-text-execution-context.js';
import { RuntimeTextExecutionContext } from './runtime-text-execution-context.js';
import {
  PromptRunRuntimeDriverSelection,
  PromptRunTextStreamOutcome,
} from '../../../../domain/prompt-run/index.js';
import { createRuntimeTextResponseGenerationContext } from './runtime-text-response-generation-collaborators.js';
import {
  MARKDOWN_DOCUMENT_DRAFT_CONTRACT_REF,
  requestedMarkdownDocumentTitle,
  validateMarkdownDocumentDraft,
  type MarkdownDocumentDraftFinding,
} from '../../../../domain/prompt-run/runtime/markdown-document-draft-contract.js';
import { sha256RuntimeTextDigest } from './runtime-text-digest.js';
import type { UnifiedRuntimeTextStreamInput } from './unified-runtime-text-stream.js';
import { projectRuntimeTextAgentConfiguration } from './runtime-text-agent-configuration.js';

export type {
  RuntimeTextCompleter,
  RuntimeTextResponseGenerationContext,
} from './runtime-text-response-generation-collaborators.js';

export type { RuntimeTextResponseGenerationInput } from './runtime-text-execution-context.js';

export type RuntimeTextResponseGenerationResult =
  | { readonly ok: true; readonly reply: string; readonly subAgentRun: SubAgentRun }
  | { readonly ok: false; readonly reason: string; readonly detail: unknown };

export class RuntimeTextResponseGeneration {
  static from(): RuntimeTextResponseGeneration {
    return new RuntimeTextResponseGeneration();
  }

  async generate(
    input: RuntimeTextResponseGenerationInput,
  ): Promise<RuntimeTextResponseGenerationResult> {
    const context = createRuntimeTextResponseGenerationContext(input);
    const execution = RuntimeTextExecutionContext.from(input);
    const isMarkdownDocumentDraft =
      input.outputContractRef === MARKDOWN_DOCUMENT_DRAFT_CONTRACT_REF;
    if (
      isMarkdownDocumentDraft &&
      requestedMarkdownDocumentTitle(input.instruction) === undefined
    ) {
      return {
        ok: false,
        reason: 'markdown_document_draft_title_required',
        detail: {
          status: 'require_context',
          outputContractRef: MARKDOWN_DOCUMENT_DRAFT_CONTRACT_REF,
        },
      };
    }
    const driverResolution = input.agentRuntimeDriverFactory.create(execution.driverRequest());
    const runtimeDriverSelection = PromptRunRuntimeDriverSelection.from(driverResolution);
    const runtimeDriver = runtimeDriverSelection.selectedDriver();
    if (!runtimeDriver) {
      const unavailable = runtimeDriverSelection.unavailableReason();
      return {
        ok: false,
        reason: unavailable?.reason ?? 'Runtime driver unavailable',
        detail: unavailable?.detail ?? driverResolution,
      };
    }

    const requestRefId = safeRuntimeRefSegment(input.requestRef.id);
    const initialStepInput = execution.driverExecutionInput(runtimeDriver.selection);
    const maxTurns = isMarkdownDocumentDraft ? 3 : 1;
    const loopResult = await input.executeBoundedModelLoop.conduct({
      plan: {
        loopRef: `loop:chat-model-response:${requestRefId}`,
        maxIterations: maxTurns,
        stopConditionRefs: isMarkdownDocumentDraft
          ? ['stop:markdown-document-contract', 'stop:iteration-budget', 'stop:no-progress']
          : ['stop:single-model-step'],
      },
      initialInput: initialStepInput,
      agentConfiguration: projectRuntimeTextAgentConfiguration({
        executionScope: input.executionScope,
        teamSettings: input.teamSettings,
        runtimeClaim: input.runtimeClaim,
        requestedModel: runtimeDriver.selection.model,
        maxTurns,
      }),
      cancellationSignal: input.cancellationSignal,
      runner: {
        execute: async ({ stepInput, stepCount, cancellationSignal }) => {
          const driverStepInput =
            cancellationSignal === undefined ? stepInput : { ...stepInput, cancellationSignal };
          const streamInput = execution.streamConsumptionInput(
            runtimeDriver.driver.stream(driverStepInput),
          );
          const streamedReply = isMarkdownDocumentDraft
            ? await consumeBufferedRuntimeTextCandidate(streamInput)
            : await consumeUnifiedRuntimeTextStream(streamInput);
          const streamOutcome = PromptRunTextStreamOutcome.from(streamedReply);
          const stream = streamOutcome.stream();
          const candidateDigest = isMarkdownDocumentDraft
            ? await sha256RuntimeTextDigest(stream.reply)
            : undefined;
          return {
            output: {
              activeRun: stream.subAgentRun,
              reply: stream.reply,
              cancelled: streamOutcome.isCancelled(),
            },
            candidateRef: `candidate:model-response:${requestRefId}:${stepCount}`,
            ...(candidateDigest === undefined ? {} : { candidateDigest }),
            effectStatus: stream.effectStatus,
          };
        },
      },
      validator: {
        validate: async ({ stepOutput }) => {
          if (stepOutput.cancelled) {
            return {
              kind: 'stop',
              validationRef: 'validation:runtime-stream-cancelled',
            };
          }
          if (!isMarkdownDocumentDraft) {
            return {
              kind: 'accept',
              validationRef: 'validation:single-model-step-accepted',
            };
          }
          const validation = validateMarkdownDocumentDraft({
            candidate: stepOutput.reply,
            instruction: input.instruction,
          });
          if (validation.accepted) {
            return {
              kind: 'accept',
              validationRef: 'validation:markdown-document-draft-accepted',
            };
          }
          return {
            kind: 'revise',
            validationRef: 'validation:markdown-document-draft-revision-required',
            retryFingerprint: await sha256RuntimeTextDigest(validation.findings.join('|')),
            nextInput: {
              ...initialStepInput,
              instruction: markdownRevisionInstruction(input.instruction, validation.findings),
              history: [
                ...initialStepInput.history,
                { role: 'assistant' as const, content: stepOutput.reply },
                {
                  role: 'user' as const,
                  content: markdownRevisionFeedback(validation.findings),
                },
              ],
            },
          };
        },
      },
    });

    const loopOutput = loopResult.output;
    if (isMarkdownDocumentDraft && loopResult.status !== 'accepted') {
      return {
        ok: false,
        reason: 'markdown_document_draft_contract_unsatisfied',
        detail: {
          status: loopResult.status,
          completedStepCount: loopResult.completedStepCount,
          receipts: loopResult.receipts,
        },
      };
    }
    if (!loopOutput) {
      return { ok: true, reply: '', subAgentRun: input.subAgentRun };
    }

    let activeRun = loopOutput.activeRun;
    const reply = loopOutput.reply;
    if (loopOutput.cancelled || loopResult.status === 'aborted') {
      return { ok: true, reply, subAgentRun: activeRun };
    }

    if (isMarkdownDocumentDraft) {
      input.clientPublisher.replyDelta(input.client, {
        delta: reply,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }

    activeRun = context.completion.complete(execution.completionInput(activeRun, reply));
    return { ok: true, reply, subAgentRun: activeRun };
  }
}

function safeRuntimeRefSegment(value: string): string {
  const normalized = value.replace(/[^A-Za-z0-9._:@+-]/g, '_').slice(0, 96);
  return normalized || 'unknown-request';
}

async function consumeBufferedRuntimeTextCandidate(input: UnifiedRuntimeTextStreamInput) {
  return consumeUnifiedRuntimeTextStream({
    ...input,
    runs: {
      isCancelled: (orchestratorRun, subAgentRun) =>
        input.runs.isCancelled(orchestratorRun, subAgentRun),
      cancellationStep: (orchestratorRun, subAgentRun) =>
        input.runs.cancellationStep(orchestratorRun, subAgentRun),
      appendSubAgentReasoning: (_client, subAgentRun) => subAgentRun,
      emitRunTrace: () => ({}) as never,
    },
    publisher: {
      streamEvent: () => undefined,
      replyDelta: () => undefined,
    },
  });
}

function markdownRevisionInstruction(
  originalInstruction: string,
  findings: readonly MarkdownDocumentDraftFinding[],
): string {
  return [
    originalInstruction,
    '',
    '[서버 출력 계약 재작성 지시]',
    markdownRevisionFeedback(findings),
  ].join('\n');
}

function markdownRevisionFeedback(findings: readonly MarkdownDocumentDraftFinding[]): string {
  return [
    '이전 후보는 서버의 Markdown 문서 계약을 충족하지 못했습니다.',
    `수정 항목: ${findings.join(', ')}`,
    '이전 후보의 유효한 내용을 보존하면서 위 항목만 교정한 전체 Markdown 본문을 다시 출력하세요.',
  ].join('\n');
}

export async function generateRuntimeTextResponse(
  input: RuntimeTextResponseGenerationInput,
): Promise<RuntimeTextResponseGenerationResult> {
  return RuntimeTextResponseGeneration.from().generate(input);
}
