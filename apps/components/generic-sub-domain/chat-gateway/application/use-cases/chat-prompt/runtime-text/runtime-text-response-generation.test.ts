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

describe('generateRuntimeTextResponse', () => {
  it('selects a runtime driver and settles streamed text into sub-agent output', async () => {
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

    const result = await generateRuntimeTextResponse({
      client,
      agentRuntimeDriverFactory: agentRuntimeDriverFactory as never,
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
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
      }),
    );
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        id: 'sub-1',
        reasoningStream: 'thinking',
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

  it('returns fallback detail when no runtime driver is available', async () => {
    const result = await generateRuntimeTextResponse({
      client: {} as never,
      agentRuntimeDriverFactory: {
        create: vi.fn(() => ({ driver: null, error: 'no driver' })),
      } as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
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
      agentRuntimeDriverFactory: {
        create: vi.fn(() => ({ driver: null, error: 'no driver' })),
      } as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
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
