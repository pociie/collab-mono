import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { ChatRuntimeAgentClaim } from '@collab/feature-agent-runtime/read-model';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { ModelReplyAnswerGeneration } from './model-reply-answer-generation.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'hello',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '모델 응답 생성',
  purpose: 'answer',
  instruction: 'hello',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry> = {
  agent: {
    agent: {
      id: 'responder',
      name: 'Responder',
      tier: 'personal',
      scope: ['chat'],
      instructions: 'Answer carefully.',
    },
    policy: {
      allowModelOverride: true,
      allowInstructionAppend: true,
      requiresApproval: false,
      preferredModel: 'gpt-test',
    },
  },
  workAreaIds: ['general'],
  flowIds: ['flow-1'],
  primaryFlowId: 'flow-1',
  reason: 'model reply',
};

describe('ModelReplyAnswerGeneration', () => {
  it('generates a model reply through the legacy stream and settles the answer', async () => {
    const client = { emit: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const generatedEvents = (async function* events() {})();
    const generateAgentReply = {
      conduct: vi.fn(() => generatedEvents),
    };
    const consumeLegacyStream = vi.fn(async () => ({
      cancelled: false,
      reply: '안녕하세요.',
      subAgentRun,
    }));
    const completeResponse = vi.fn(async () => subAgentRun);

    await ModelReplyAnswerGeneration.from({
      client,
      runs: runs as never,
      clientPublisher: { streamEvent: vi.fn(), replyCompleted: vi.fn() } as never,
      agentRuntimeDriverFactory: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      generateAgentReply: generateAgentReply as never,
      useUnifiedRuntimeDriver: false,
      consumeLegacyStream: consumeLegacyStream as never,
      completeResponse: completeResponse as never,
    }).generate({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      prepared: { manifest: {}, assemblyPlan: {} } as never,
      runtimeClaim,
      content: 'hello',
      history: [],
      contextRefs: [],
      promptRunLookup: (() => undefined) as never,
      model: 'gpt-test',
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
      flowId: 'flow-1',
    });

    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        runId: 'sub-1',
      }),
    );
    expect(generateAgentReply.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        system: expect.stringContaining('[Claimed Agent Instructions]'),
        messages: [{ role: 'user', content: 'hello' }],
        model: 'gpt-test',
      }),
    );
    expect(consumeLegacyStream).toHaveBeenCalledWith(
      expect.objectContaining({
        events: generatedEvents,
        client,
        subAgentRun,
        requestRef,
        projectTraceEvents: true,
      }),
    );
    expect(completeResponse).toHaveBeenCalledWith(
      expect.objectContaining({
        client,
        orchestratorRun,
        subAgentRun,
        requestRef,
        reply: '안녕하세요.',
        flowId: 'flow-1',
        subAgentCompletion: {
          outputSummary: '모델 응답 생성을 완료했습니다.',
          traceSummary: '모델 응답을 생성했습니다.',
        },
      }),
    );
  });

  it('stops after a unified runtime failure without invoking the legacy generator', async () => {
    const client = { emit: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const generateAgentReply = { conduct: vi.fn() };
    const generateRuntimeText = vi.fn(async () => ({
      ok: false as const,
      reason: 'runtime attestation failed',
      detail: { category: 'attestation' },
    }));

    const generation = ModelReplyAnswerGeneration.from({
      client,
      runs: runs as never,
      clientPublisher: { streamEvent: vi.fn(), replyCompleted: vi.fn() } as never,
      agentRuntimeDriverFactory: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      generateAgentReply: generateAgentReply as never,
      useUnifiedRuntimeDriver: true,
      generateRuntimeText,
      consumeLegacyStream: vi.fn() as never,
      completeResponse: vi.fn() as never,
    });

    await expect(
      generation.generate({
        requestRef,
        orchestratorRun,
        subAgentRun,
        teamSettings: { modelProviders: [], modelAuth: [], entries: [], declarations: [] },
        prepared: { manifest: {}, assemblyPlan: {} },
        runtimeClaim,
        content: 'hello',
        history: [],
        contextRefs: [],
        promptRunLookup: () => undefined,
        model: 'gpt-test',
        toolPolicy: {
          executionProfile: 'guided',
          webSearch: 'disabled',
          browserFetch: 'disabled',
          fileRead: 'workspaceOnly',
          shellCommand: 'disabled',
          workspaceEdit: 'proposalOnly',
          providerNativeTools: 'disabled',
        },
        runtimeSandbox: {},
        flowId: 'flow-1',
        runtimeRouteSession: {},
      } as never),
    ).rejects.toThrow('Unified runtime execution unavailable');

    expect(generateAgentReply.conduct).not.toHaveBeenCalled();
    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        type: 'guardrail',
        summary: 'runtime attestation failed',
      }),
    );
  });
});
