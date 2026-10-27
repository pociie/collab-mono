import { randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { Mastra } from '@mastra/core/mastra';
import { InMemoryStore } from '@mastra/core/storage';
import { z } from 'zod';
import type {
  ContextRequiredRequest,
  ContextRequiredQuestion,
  ContextRequiredResponse,
  ContextRequiredWorkflow,
  ContextRequiredWorkflowSuspension,
  OpenContextRequiredWorkflowInput,
  ResumeContextRequiredWorkflowInput,
} from '../../../application/ports/outbound/hitl/context-required-workflow.js';
import { userOwnedContextGaps } from '../../../domain/prompt-run/index.js';

const CONTEXT_REQUIRED_TTL_MS = 15 * 60 * 1_000;

const dispositionSchema = z.enum(['provided', 'insufficient_information', 'defer', 'decline']);
const responseSchema = z
  .object({
    disposition: dispositionSchema,
    content: z.string().trim().min(1).max(16_000).optional(),
  })
  .superRefine((value, context) => {
    if (value.disposition === 'provided' && !value.content) {
      context.addIssue({
        code: 'custom',
        path: ['content'],
        message: 'provided context requires non-empty content',
      });
    }
  });
const requestRefSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  excerpt: z.string(),
});
const taskRefSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  status: z.enum(['queued', 'running', 'completed', 'failed']).optional(),
});
const instructionContextSchema = z.object({
  kind: z.literal('plan_document_generation'),
  profile: z.literal('plan-document-generation/v1'),
  sourceRefs: z.array(z.string().min(1)).min(1),
  outputContractRefs: z.array(z.string().min(1)).min(1),
  retainedAcrossResume: z.literal(true),
});
const contextRequestSchema = z.object({
  id: z.string().min(1),
  workflowRunId: z.string().min(1),
  requestRef: requestRefSchema,
  taskRef: taskRefSchema.optional(),
  status: z.literal('presented'),
  purpose: z.literal('clarification'),
  informationClass: z.enum([
    'intended_outcome',
    'acceptance_criteria',
    'effect_boundary',
    'risk_tolerance',
    'missing_higher_mode_fact',
  ]),
  question: z.string().min(1),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        informationClass: z.enum([
          'intended_outcome',
          'acceptance_criteria',
          'effect_boundary',
          'risk_tolerance',
          'missing_higher_mode_fact',
        ]),
        sourceGap: z.string().min(1),
        question: z.string().min(1),
        whyNeeded: z.string().min(1),
        answerShape: z.literal('free_text'),
      }),
    )
    .min(1)
    .max(8),
  explanation: z.string().min(1),
  expectedImpact: z.string().min(1),
  noAnswerDisposition: z.literal('defer'),
  resumeTarget: z.literal('prompt_run_pre_execution_re_evaluation'),
  gapFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  authorityEffect: z.literal('none'),
  feedbackUse: z.literal('request_re_evaluation_only'),
  retention: z.literal('runtime_private'),
  missingContext: z.array(z.string()),
  instructionContext: instructionContextSchema.optional(),
  allowedDispositions: z.array(dispositionSchema),
  createdAt: z.number().int(),
  expiresAt: z.number().int(),
});
const workflowInputSchema = z.object({
  contextRequest: contextRequestSchema,
});
const collectContextStep = createStep({
  id: 'collect-context',
  inputSchema: workflowInputSchema,
  outputSchema: responseSchema,
  suspendSchema: contextRequestSchema,
  resumeSchema: responseSchema,
  execute: async ({ inputData, resumeData, suspend }) => {
    if (!resumeData) return await suspend(inputData.contextRequest);
    return responseSchema.parse(resumeData);
  },
});
const contextRequiredMastraWorkflow = createWorkflow({
  id: 'collab-context-required-hitl',
  description: 'Suspend one prompt run for bounded, user-owned clarification.',
  inputSchema: workflowInputSchema,
  outputSchema: responseSchema,
  options: { validateInputs: true },
})
  .then(collectContextStep)
  .commit();

interface MastraContextRun {
  resume(input: { readonly step: string; readonly resumeData: ContextRequiredResponse }): Promise<{
    readonly status: string;
    readonly result?: unknown;
  }>;
}

interface PendingContextRequest {
  readonly connectionId: string;
  readonly request: ContextRequiredRequest;
  readonly run: MastraContextRun;
  readonly resolve: (response: ContextRequiredResponse) => void;
  readonly timeout: NodeJS.Timeout;
  resuming: boolean;
}

export class MastraContextRequiredWorkflow implements ContextRequiredWorkflow {
  private readonly pending = new Map<string, PendingContextRequest>();
  private readonly presentedFingerprints = new Set<string>();
  private readonly mastra = new Mastra({
    // Raw HITL questions and answers are request-private and disappear with this process.
    storage: new InMemoryStore({ id: 'collab-context-required-runtime-private' }),
    workflows: { contextRequired: contextRequiredMastraWorkflow },
  });

  async open(input: OpenContextRequiredWorkflowInput): Promise<ContextRequiredWorkflowSuspension> {
    this.expireStaleRequests(Date.now());
    const createdAt = Date.now();
    const workflowRunId = `hitl-${randomUUID()}`;
    const request = contextRequest(input, workflowRunId, createdAt);
    const fingerprintKey = `${input.connectionId}:${input.requestRef.id}:${request.gapFingerprint}`;
    if (this.presentedFingerprints.has(fingerprintKey)) {
      throw new Error('An unchanged context-required question set was already presented.');
    }
    this.presentedFingerprints.add(fingerprintKey);
    const waitForResponse = deferred<ContextRequiredResponse>();
    try {
      const workflow = this.mastra.getWorkflow('contextRequired');
      const run = await workflow.createRun({
        runId: workflowRunId,
        disableScorers: true,
      });
      const started = await run.start({
        inputData: workflowInputSchema.parse({ contextRequest: request }),
      });
      if (started.status !== 'suspended') {
        throw new Error(`Mastra context-required workflow did not suspend: ${started.status}`);
      }
      const timeout = setTimeout(
        () => {
          this.expirePendingRequest(request.id);
        },
        Math.max(0, request.expiresAt - Date.now()),
      );
      timeout.unref?.();
      this.pending.set(request.id, {
        connectionId: input.connectionId,
        request,
        run,
        resolve: waitForResponse.resolve,
        timeout,
        resuming: false,
      });
    } catch (error) {
      this.presentedFingerprints.delete(fingerprintKey);
      throw error;
    }
    return {
      request,
      response: waitForResponse.promise,
    };
  }

  async resume(input: ResumeContextRequiredWorkflowInput): Promise<ContextRequiredResponse> {
    this.expireStaleRequests(Date.now());
    const pending = this.pending.get(input.contextRequestId);
    if (
      !pending ||
      pending.connectionId !== input.connectionId ||
      pending.request.requestRef.id !== input.requestRefId ||
      pending.resuming
    ) {
      throw new Error('context-required workflow is unavailable');
    }
    pending.resuming = true;
    try {
      const response = responseSchema.parse(input.response);
      const resumed = await pending.run.resume({
        step: 'collect-context',
        resumeData: response,
      });
      if (resumed.status !== 'success') {
        throw new Error(`Mastra context-required workflow did not resume: ${resumed.status}`);
      }
      const result = responseSchema.parse(resumed.result);
      this.pending.delete(input.contextRequestId);
      clearTimeout(pending.timeout);
      pending.resolve(result);
      return result;
    } catch (error) {
      pending.resuming = false;
      throw error;
    }
  }

  private expireStaleRequests(now: number): void {
    for (const [id, pending] of this.pending) {
      if (pending.request.expiresAt > now) continue;
      this.expirePendingRequest(id);
    }
  }

  private expirePendingRequest(id: string): void {
    const pending = this.pending.get(id);
    if (!pending) return;
    this.pending.delete(id);
    clearTimeout(pending.timeout);
    pending.resuming = true;
    const response: ContextRequiredResponse = { disposition: 'defer' };
    pending.resolve(response);
    void pending.run
      .resume({
        step: 'collect-context',
        resumeData: response,
      })
      .catch(() => undefined);
  }
}

function contextRequest(
  input: OpenContextRequiredWorkflowInput,
  workflowRunId: string,
  createdAt: number,
): ContextRequiredRequest {
  const missingContext = userOwnedMissingContext(input.missingContext);
  const questions = contextQuestions(missingContext);
  if (questions.length === 0) {
    throw new Error('No user-owned context gap is available for HITL clarification.');
  }
  return {
    id: `context-${randomUUID()}`,
    workflowRunId,
    requestRef: { ...input.requestRef },
    ...(input.taskRef ? { taskRef: { ...input.taskRef } } : {}),
    status: 'presented',
    purpose: 'clarification',
    informationClass: questions[0]?.informationClass ?? 'missing_higher_mode_fact',
    question: questions.map((item, index) => `${index + 1}. ${item.question}`).join('\n'),
    questions,
    explanation: `실행 신뢰도 ${Math.round(input.score * 100)}%가 기준 ${Math.round(input.threshold * 100)}%보다 낮아 모델 실행을 잠시 보류했습니다.`,
    expectedImpact:
      '답변은 이 요청의 컨텍스트에만 추가되며, 원래 실행 소유자가 다시 평가한 뒤 모델 실행 여부를 결정합니다.',
    noAnswerDisposition: 'defer',
    resumeTarget: 'prompt_run_pre_execution_re_evaluation',
    gapFingerprint: gapFingerprint(missingContext),
    authorityEffect: 'none',
    feedbackUse: 'request_re_evaluation_only',
    retention: 'runtime_private',
    missingContext,
    ...(input.instructionContext
      ? {
          instructionContext: {
            ...input.instructionContext,
            sourceRefs: [...input.instructionContext.sourceRefs],
            outputContractRefs: [...input.instructionContext.outputContractRefs],
          },
        }
      : {}),
    allowedDispositions: ['provided', 'insufficient_information', 'defer', 'decline'],
    createdAt,
    expiresAt: createdAt + CONTEXT_REQUIRED_TTL_MS,
  };
}

function gapFingerprint(gaps: readonly string[]): string {
  return createHash('sha256')
    .update(JSON.stringify([...gaps].sort()))
    .digest('hex');
}

function userOwnedMissingContext(values: readonly string[]): readonly string[] {
  return userOwnedContextGaps(values);
}

function contextQuestions(gaps: readonly string[]): readonly ContextRequiredQuestion[] {
  return gaps.map((gap, index) => {
    const informationClass = informationClassFor(gap);
    return {
      id: `context-gap-${index + 1}`,
      informationClass,
      sourceGap: gap,
      question: questionFor(gap, informationClass),
      whyNeeded: `실행 전 컨텍스트 평가에서 “${gap}” 항목이 확인되지 않았습니다. 이 값은 사용자 의도를 추측하지 않고 확정해야 합니다.`,
      answerShape: 'free_text',
    };
  });
}

function informationClassFor(gap: string): ContextRequiredQuestion['informationClass'] {
  if (/완료|검증|성공|품질|기준|acceptance/iu.test(gap)) return 'acceptance_criteria';
  if (/효과|변경|허용|제외|범위|scope/iu.test(gap)) return 'effect_boundary';
  if (/위험|리스크|보안|privacy|개인정보/iu.test(gap)) return 'risk_tolerance';
  if (/목적|목표|결과|사용처|outcome/iu.test(gap)) return 'intended_outcome';
  return 'missing_higher_mode_fact';
}

function questionFor(
  gap: string,
  informationClass: ContextRequiredQuestion['informationClass'],
): string {
  if (informationClass === 'acceptance_criteria') {
    return `“${gap}”에 대해 어떤 상태가 완료로 인정되는지 알려 주세요.`;
  }
  if (informationClass === 'effect_boundary') {
    return `“${gap}”에 대해 허용할 범위와 제외할 범위를 알려 주세요.`;
  }
  if (informationClass === 'risk_tolerance') {
    return `“${gap}”에 대해 허용 가능한 수준과 피해야 할 조건을 알려 주세요.`;
  }
  if (informationClass === 'intended_outcome') {
    return `“${gap}”에 대해 원하는 최종 결과와 사용 목적을 알려 주세요.`;
  }
  return `실행에 필요한 “${gap}” 정보를 알려 주세요.`;
}

function deferred<T>(): {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
} {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(resolvePromise => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}
