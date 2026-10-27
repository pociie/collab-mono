import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { AgentRuntimeDriverEvent } from '@collab/feature-agent-runtime/read-model';
import {
  generateRuntimeTextResponse,
  RuntimeTextResponseGeneration,
} from './runtime-text-response-generation.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';

async function* events(
  items: readonly AgentRuntimeDriverEvent[],
): AsyncIterable<AgentRuntimeDriverEvent> {
  for (const item of items) yield item;
}

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Answer me',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Model response',
  purpose: 'answer user',
  instruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const runtimePolicyContext = {
  runtimeClaim: {
    workAreaIds: [],
    flowIds: [],
    primaryFlowId: 'flow-1',
    reason: 'test',
  },
  executionScope: {
    schema: 'conversation-execution-scope-binding/v1',
    frameworkRef: 'framework:collab',
    teamRef: 'team:test',
    personalTemplateRef: 'personal-template:active',
    runtimeAssignmentRef: 'runtime-assignment:req-1',
    personalTemplateBoundary: 'identity_free',
    runtimeAssignmentBoundary: 'private_runtime',
  },
} as const;

async function conductTestLoop(input: any) {
  let stepInput = input.initialInput;
  let output: unknown;
  for (let stepCount = 1; stepCount <= input.plan.maxIterations; stepCount += 1) {
    const execution = await input.runner.execute({
      stepInput,
      stepCount,
      cancellationSignal: input.cancellationSignal,
    });
    output = execution.output;
    const decision = await input.validator.validate({
      stepOutput: execution.output,
      candidateRef: execution.candidateRef,
      candidateDigest: execution.candidateDigest,
      stepCount,
    });
    if (decision.kind === 'accept') {
      return {
        status: 'accepted',
        finalDecision: 'accepted',
        completedStepCount: stepCount,
        output,
        receipts: [],
      };
    }
    if (decision.kind === 'stop') {
      return {
        status: 'validation_stopped',
        finalDecision: 'validation_stopped',
        completedStepCount: stepCount,
        output,
        receipts: [],
      };
    }
    stepInput = decision.nextInput;
  }
  return {
    status: 'iteration_budget_exhausted',
    finalDecision: 'iteration_budget_exhausted',
    completedStepCount: input.plan.maxIterations,
    output,
    receipts: [],
  };
}

function runtimeGenerationHarness(input: {
  readonly stream: () => AsyncIterable<AgentRuntimeDriverEvent>;
  readonly instruction?: string;
  readonly outputContractRef?: string;
  readonly providerId?: string;
}) {
  const providerId = input.providerId ?? 'openai';
  const clientPublisher = { streamEvent: vi.fn(), replyDelta: vi.fn() };
  const runs = {
    isCancelled: vi.fn(() => false),
    cancellationStep: vi.fn(() => ({ kind: 'continue_execution' })),
    appendSubAgentReasoning: vi.fn((_client, run) => run),
    emitRunTrace: vi.fn(),
    updateSubAgentRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
  };
  const executeBoundedModelLoop = { conduct: vi.fn(conductTestLoop) };
  return {
    clientPublisher,
    runs,
    executeBoundedModelLoop,
    request: {
      client: { id: 'socket-1', emit: vi.fn() },
      executeBoundedModelLoop,
      agentRuntimeDriverFactory: {
        create: () => ({
          driver: {
            surface: 'local_cli',
            capabilities: {
              nativeHandoff: true,
              nativeMcp: true,
              nativeGuardrails: true,
              dynamicWorkflow: true,
              structuredOutput: true,
              streaming: true,
            },
            stream: input.stream,
            run: vi.fn(),
          },
          selection: {
            surface: 'local_cli',
            modelProviderId: providerId,
            model: 'gpt-test',
            fallbackSurfaces: [],
            reason: 'configured',
          },
        }),
      },
      runs,
      clientPublisher,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: {
        modelProviders: [{ id: providerId, kind: providerId, models: ['gpt-test'] }],
        modelAuth: [{ providerId, authenticated: true }],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: {},
        assemblyPlan: {},
        runtimeAccess: {
          effectiveToolPolicy: {
            executionProfile: 'strict',
            webSearch: 'disabled',
            browserFetch: 'disabled',
            fileRead: 'workspaceOnly',
            shellCommand: 'disabled',
            workspaceEdit: 'disabled',
            providerNativeTools: 'disabled',
          },
          sandbox: { kind: 'runtime-filesystem-sandbox', mode: 'read_only' },
        },
      },
      route: 'model_response',
      instruction: input.instruction ?? 'Answer me',
      system: 'system',
      history: [{ role: 'user', content: 'request' }],
      providerId,
      model: 'gpt-test',
      toolPolicy: {
        executionProfile: 'strict',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: { kind: 'runtime-filesystem-sandbox', mode: 'read_only' },
      ...(input.outputContractRef === undefined
        ? {}
        : { outputContractRef: input.outputContractRef }),
      outputSummary: 'response complete',
      completedTraceSummary: 'response completed',
      runtimeRouteSession: {},
    } as never,
  };
}

describe('generateRuntimeTextResponse', () => {
  it('selects a runtime driver and settles streamed text into sub-agent output', async () => {
    const cancellationController = new AbortController();
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedSubAgent = {
      ...subAgentRun,
      status: 'completed' as const,
      output: {
        kind: 'text' as const,
        summary: '모델 응답 생성을 완료했습니다.',
        content: 'hello world',
      },
    };
    const runs = {
      isCancelled: vi.fn(() => false),
      cancellationStep: vi.fn(() => ({ kind: 'continue_execution' })),
      appendSubAgentReasoning: vi.fn((_client, run, text) => ({
        ...run,
        reasoningStream: `${run.reasoningStream ?? ''}${text}`,
      })),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(() => completedSubAgent),
    };
    const clientPublisher = {
      streamEvent: vi.fn(),
      replyDelta: vi.fn(),
    };
    const stream = vi.fn(() =>
      events([
        { type: 'driver_selected', surface: 'local_cli', reason: 'configured' },
        { type: 'reasoning_delta', text: 'thinking' },
        { type: 'text_delta', text: 'hello' },
        { type: 'output_created', output: { kind: 'text', content: 'hello world' } },
      ]),
    );
    const agentRuntimeDriverFactory = {
      create: vi.fn(() => ({
        driver: {
          surface: 'local_cli',
          capabilities: {
            nativeHandoff: true,
            nativeMcp: true,
            nativeGuardrails: true,
            dynamicWorkflow: true,
            structuredOutput: true,
            streaming: true,
          },
          stream,
          run: vi.fn(),
        },
        selection: {
          surface: 'local_cli',
          modelProviderId: 'openai',
          model: 'gpt-test',
          fallbackSurfaces: [],
          reason: 'configured',
        },
      })),
    };
    const executeBoundedModelLoop = {
      conduct: vi.fn(conductTestLoop),
    };

    const result = await generateRuntimeTextResponse({
      client,
      executeBoundedModelLoop: executeBoundedModelLoop as never,
      agentRuntimeDriverFactory: agentRuntimeDriverFactory as never,
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: {
        modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
        modelAuth: [{ providerId: 'openai', authenticated: true }],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: { mcps: [{ name: 'filesystem' }] },
        assemblyPlan: { id: 'assembly-1' },
        runtimeAccess: {
          effectiveToolPolicy: {
            executionProfile: 'strict',
            webSearch: 'disabled',
            browserFetch: 'disabled',
            fileRead: 'workspaceOnly',
            shellCommand: 'disabled',
            workspaceEdit: 'disabled',
            providerNativeTools: 'disabled',
          },
          sandbox: {
            kind: 'runtime-filesystem-sandbox',
            mode: 'read_only',
          },
        },
      } as never,
      route: 'model_response',
      instruction: 'Answer me',
      system: 'system',
      history: [{ role: 'user', content: 'Answer me' }],
      providerId: 'openai',
      model: 'gpt-test',
      reasoningEffort: 'medium',
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      outputSummary: '모델 응답 생성을 완료했습니다.',
      completedTraceSummary: '모델 응답을 생성했습니다.',
      cancellationSignal: cancellationController.signal,
    });

    expect(result).toEqual({
      ok: true,
      reply: 'hello world',
      subAgentRun: completedSubAgent,
    });
    expect(agentRuntimeDriverFactory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        preferredProviderId: 'openai',
        preferredModel: 'gpt-test',
        preferredReasoningEffort: 'medium',
        requiresNativeMcp: true,
      }),
    );
    expect(stream).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: 'sub-1',
        requestRefId: 'req-1',
        route: 'model_response',
        outputContract: { kind: 'text', summary: '모델 응답 생성을 완료했습니다.' },
        toolPolicy: expect.objectContaining({
          executionProfile: 'strict',
          workspaceEdit: 'disabled',
        }),
        runtimeSandbox: expect.objectContaining({
          kind: 'runtime-filesystem-sandbox',
          mode: 'read_only',
        }),
        cancellationSignal: cancellationController.signal,
      }),
    );
    expect(stream).toHaveBeenCalledTimes(1);
    expect(executeBoundedModelLoop.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        plan: expect.objectContaining({
          loopRef: 'loop:chat-model-response:req-1',
          maxIterations: 1,
        }),
        cancellationSignal: cancellationController.signal,
      }),
    );
    expect(runs.appendSubAgentReasoning).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ id: 'sub-1' }),
      'thinking',
    );
    expect(clientPublisher.streamEvent).toHaveBeenCalledWith(
      client,
      { type: 'reasoning_summary_delta', text: 'thinking' },
      expect.objectContaining({ requestRef }),
    );
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        id: 'sub-1',
      }),
      expect.objectContaining({
        status: 'completed',
        output: expect.objectContaining({
          content: 'hello world',
        }),
      }),
    );
    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        runId: 'sub-1',
        type: 'output_created',
        summary: '모델 응답을 생성했습니다.',
      }),
    );
  });

  it('streams provider reasoning summaries separately from final response text', async () => {
    const harness = runtimeGenerationHarness({
      providerId: 'anthropic',
      stream: () =>
        events([
          { type: 'reasoning_delta', text: 'provider reasoning summary' },
          { type: 'text_delta', text: 'public answer' },
          { type: 'output_created', output: { kind: 'text', content: 'public answer' } },
        ]),
    });

    const result = await generateRuntimeTextResponse(harness.request as never);

    expect(result).toEqual(
      expect.objectContaining({
        ok: true,
        reply: 'public answer',
      }),
    );
    expect(harness.runs.appendSubAgentReasoning).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: 'sub-1' }),
      'provider reasoning summary',
    );
    expect(harness.clientPublisher.streamEvent).toHaveBeenCalledWith(
      expect.anything(),
      { type: 'reasoning_summary_delta', text: 'provider reasoning summary' },
      expect.objectContaining({ requestRef }),
    );
    expect(harness.clientPublisher.replyDelta).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ delta: 'public answer' }),
    );
  });

  it('buffers bounded Markdown candidates, revises from the latest private candidate, and publishes only the accepted revision', async () => {
    const clientPublisher = { streamEvent: vi.fn(), replyDelta: vi.fn() };
    const runs = {
      isCancelled: vi.fn(() => false),
      cancellationStep: vi.fn(() => ({ kind: 'continue_execution' })),
      appendSubAgentReasoning: vi.fn((_client, run) => run),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
    };
    const candidates = [
      '```markdown\n# 잘못된 제목\n\n초안\n```',
      '# 결제 모듈 PRD\n\n## 문제\n\n결제 실패를 줄입니다.',
    ];
    const stream = vi.fn(() => {
      const candidate = candidates.shift();
      return events([
        { type: 'reasoning_delta', text: 'private reasoning' },
        { type: 'text_delta', text: candidate ?? '' },
        { type: 'output_created', output: { kind: 'text', content: candidate ?? '' } },
      ]);
    });
    const executeBoundedModelLoop = { conduct: vi.fn(conductTestLoop) };

    const result = await generateRuntimeTextResponse({
      client: { id: 'socket-1', emit: vi.fn() } as never,
      executeBoundedModelLoop: executeBoundedModelLoop as never,
      agentRuntimeDriverFactory: {
        create: () => ({
          driver: {
            surface: 'local_cli',
            capabilities: {
              nativeHandoff: true,
              nativeMcp: true,
              nativeGuardrails: true,
              dynamicWorkflow: true,
              structuredOutput: true,
              streaming: true,
            },
            stream,
            run: vi.fn(),
          },
          selection: {
            surface: 'local_cli',
            modelProviderId: 'openai',
            model: 'gpt-test',
            fallbackSurfaces: [],
            reason: 'configured',
          },
        }),
      } as never,
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: {
        modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
        modelAuth: [{ providerId: 'openai', authenticated: true }],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: {},
        assemblyPlan: {},
        runtimeAccess: {
          effectiveToolPolicy: {
            executionProfile: 'strict',
            webSearch: 'disabled',
            browserFetch: 'disabled',
            fileRead: 'workspaceOnly',
            shellCommand: 'disabled',
            workspaceEdit: 'disabled',
            providerNativeTools: 'disabled',
          },
          sandbox: { kind: 'runtime-filesystem-sandbox', mode: 'read_only' },
        },
      } as never,
      route: 'model_response',
      instruction: 'Markdown 문서 초안을 작성해 주세요.\n문서 제목: 결제 모듈 PRD',
      system: 'system',
      history: [{ role: 'user', content: '문서 초안' }],
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: {
        executionProfile: 'strict',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: { kind: 'runtime-filesystem-sandbox', mode: 'read_only' },
      outputContractRef: 'contract:markdown-document-draft',
      outputSummary: '문서 초안 생성을 완료했습니다.',
      completedTraceSummary: '문서 초안을 생성했습니다.',
      runtimeRouteSession: {} as never,
    });

    expect(result).toMatchObject({
      ok: true,
      reply: '# 결제 모듈 PRD\n\n## 문제\n\n결제 실패를 줄입니다.',
    });
    expect(stream).toHaveBeenCalledTimes(2);
    expect(executeBoundedModelLoop.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ plan: expect.objectContaining({ maxIterations: 3 }) }),
    );
    expect(stream.mock.calls[1]?.[0]).toMatchObject({
      history: expect.arrayContaining([
        expect.objectContaining({
          role: 'assistant',
          content: expect.stringContaining('잘못된 제목'),
        }),
        expect.objectContaining({
          role: 'user',
          content: expect.stringContaining('fenced_block_present'),
        }),
      ]),
    });
    expect(clientPublisher.replyDelta).toHaveBeenCalledTimes(1);
    expect(clientPublisher.replyDelta).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        delta: '# 결제 모듈 PRD\n\n## 문제\n\n결제 실패를 줄입니다.',
      }),
    );
    expect(clientPublisher.replyDelta).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ delta: expect.stringContaining('잘못된 제목') }),
    );
    expect(runs.appendSubAgentReasoning).not.toHaveBeenCalled();
  });

  it('requires a document title before resolving a driver or starting the loop', async () => {
    const create = vi.fn();
    const conduct = vi.fn();

    const result = await generateRuntimeTextResponse({
      client: {} as never,
      executeBoundedModelLoop: { conduct } as never,
      agentRuntimeDriverFactory: { create } as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: { modelProviders: [], modelAuth: [], entries: [], declarations: [] },
      prepared: { manifest: {}, assemblyPlan: {} } as never,
      route: 'model_response',
      instruction: '제목 정보 없이 Markdown 문서 초안을 작성해 주세요.',
      system: 'system',
      history: [],
      toolPolicy: {
        webSearch: 'disabled',
        browserFetch: 'disabled',
        workspaceEdit: 'disabled',
      },
      runtimeSandbox: {} as never,
      outputContractRef: 'contract:markdown-document-draft',
      outputSummary: 'summary',
      completedTraceSummary: 'trace',
      runtimeRouteSession: {} as never,
    });

    expect(result).toEqual({
      ok: false,
      reason: 'markdown_document_draft_title_required',
      detail: {
        status: 'require_context',
        outputContractRef: 'contract:markdown-document-draft',
      },
    });
    expect(create).not.toHaveBeenCalled();
    expect(conduct).not.toHaveBeenCalled();
  });

  it('returns a stable failure after three distinct invalid Markdown candidates', async () => {
    const candidates = [
      '# 다른 제목\n\n본문',
      '```markdown\n# 결제 모듈 PRD\n\n본문\n```',
      '# 결제 모듈 PRD\n\n본문\n\n원하시면 더 작성해 드릴까요?',
    ];
    const stream = vi.fn(() => {
      const candidate = candidates.shift() ?? '';
      return events([
        { type: 'text_delta', text: candidate },
        { type: 'output_created', output: { kind: 'text', content: candidate } },
      ]);
    });
    const harness = runtimeGenerationHarness({
      stream,
      instruction: 'Markdown 문서 초안을 작성해 주세요.\n문서 제목: 결제 모듈 PRD',
      outputContractRef: 'contract:markdown-document-draft',
    });

    const result = await generateRuntimeTextResponse(harness.request);

    expect(result).toEqual({
      ok: false,
      reason: 'markdown_document_draft_contract_unsatisfied',
      detail: {
        status: 'iteration_budget_exhausted',
        completedStepCount: 3,
        receipts: [],
      },
    });
    expect(stream).toHaveBeenCalledTimes(3);
    expect(harness.clientPublisher.replyDelta).not.toHaveBeenCalled();
  });

  it('counts one model step while draining one hundred stream chunks', async () => {
    const stream = vi.fn(() =>
      events([
        ...Array.from({ length: 100 }, () => ({ type: 'text_delta', text: 'a' }) as const),
        { type: 'output_created', output: { kind: 'text', content: 'done' } },
      ]),
    );
    const harness = runtimeGenerationHarness({ stream });

    const result = await generateRuntimeTextResponse(harness.request);

    expect(result).toMatchObject({ ok: true, reply: 'done' });
    expect(stream).toHaveBeenCalledTimes(1);
    expect(harness.executeBoundedModelLoop.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ plan: expect.objectContaining({ maxIterations: 1 }) }),
    );
    expect(harness.clientPublisher.replyDelta).toHaveBeenCalledTimes(100);
  });

  it('does not report a cancelled runtime iterator as a settled model effect', async () => {
    const harness = runtimeGenerationHarness({
      stream: () => events([{ type: 'text_delta', text: 'partial' }]),
    });
    harness.runs.isCancelled.mockReturnValue(true);
    const observedEffects: string[] = [];
    harness.executeBoundedModelLoop.conduct.mockImplementationOnce(async input => {
      const execution = await input.runner.execute({
        stepInput: input.initialInput,
        stepCount: 1,
        cancellationSignal: input.cancellationSignal,
      });
      observedEffects.push(execution.effectStatus);
      return {
        status: 'effect_not_settled',
        finalDecision: 'effect_not_settled',
        completedStepCount: 1,
        output: execution.output,
        receipts: [],
      };
    });

    const result = await generateRuntimeTextResponse(harness.request);

    expect(observedEffects).toEqual(['unknown']);
    expect(result).toMatchObject({ ok: true, reply: '' });
  });

  it('returns fallback detail when no runtime driver is available', async () => {
    const result = await generateRuntimeTextResponse({
      client: {} as never,
      executeBoundedModelLoop: { conduct: vi.fn() } as never,
      agentRuntimeDriverFactory: {
        create: vi.fn(() => ({ driver: null, error: 'no driver' })),
      } as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: {},
        assemblyPlan: {},
      } as never,
      route: 'model_response',
      instruction: 'Answer me',
      system: 'system',
      history: [],
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      outputSummary: 'summary',
      completedTraceSummary: 'trace',
    });

    expect(result).toMatchObject({
      ok: false,
      reason: 'no driver',
    });
  });

  it('exposes the same generation behavior through the runtime text response object', async () => {
    const result = await RuntimeTextResponseGeneration.from().generate({
      client: {} as never,
      executeBoundedModelLoop: { conduct: vi.fn() } as never,
      agentRuntimeDriverFactory: {
        create: vi.fn(() => ({ driver: null, error: 'no driver' })),
      } as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
      ...runtimePolicyContext,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: {},
        assemblyPlan: {},
      } as never,
      route: 'model_response',
      instruction: 'Answer me',
      system: 'system',
      history: [],
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      outputSummary: 'summary',
      completedTraceSummary: 'trace',
    });

    expect(result).toMatchObject({
      ok: false,
      reason: 'no driver',
    });
  });
});
