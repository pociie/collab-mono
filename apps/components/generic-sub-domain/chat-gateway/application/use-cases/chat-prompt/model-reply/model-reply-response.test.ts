import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  answerModelReply,
  ModelReplyResponse,
} from './model-reply-response.js';
import {
  consumeLegacyModelReplyStream,
} from './legacy-model-reply-stream.js';
import {
  createRuntimeManifestPreparation,
} from '../runtime-manifest/runtime-manifest-preparation.js';
import {
  openRouteControlSurfaceNegotiations,
} from '../negotiation/negotiation-session-opening.js';
import {
  completeModelReplyResponse,
} from './model-reply-response-completion.js';
import {
  PromptRouteControl,
} from '../prompt-route/index.js';

vi.mock('../runtime-manifest/runtime-manifest-preparation.js', () => ({
  createRuntimeManifestPreparation: vi.fn(() => ({
    manifest: {},
    assemblyPlan: {},
  })),
}));

vi.mock('./legacy-model-reply-stream.js', () => ({
  consumeLegacyModelReplyStream: vi.fn(async (input: { subAgentRun: SubAgentRun }) => ({
    cancelled: false,
    reply: '안녕하세요.',
    subAgentRun: input.subAgentRun,
  })),
}));

vi.mock('../negotiation/negotiation-session-opening.js', () => ({
  openRouteControlSurfaceNegotiations: vi.fn(),
}));

vi.mock('./model-reply-response-completion.js', () => ({
  completeModelReplyResponse: vi.fn(
    async (input: { subAgentRun: SubAgentRun }) => input.subAgentRun,
  ),
}));

vi.mock('../runtime-text/runtime-text-response-generation.js', () => ({
  generateRuntimeTextResponse: vi.fn(),
}));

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
  subAgentRunIds: [],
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

const routeContract: AgentWorkflowRouteContract = {
  id: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'model_response',
  topology: 'direct',
  selectedAgents: [],
  modelSelection: { tier: 'default' },
  contextPlan: {
    requiredKinds: [],
    optionalKinds: [],
    missingKinds: [],
  },
  toolPolicy: {
    workspaceEdit: 'disabled',
    webSearch: 'disabled',
    localTools: 'guided',
  },
  approvalPolicy: {
    required: false,
  },
  controlPlane: {
    artifactExpectations: [],
    surfaces: [],
  },
  trace: {
    classifier: 'deterministic',
    confidence: 0.9,
    reasoning: 'test',
    evidenceIds: [],
    policyRuleIds: [],
  },
};

describe('answerModelReply', () => {
  it('prepares a model response run and settles the legacy model reply', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const routeControl = PromptRouteControl.fromRouteContract(routeContract);
    const runs = {
      createSubAgentRun: vi.fn(() => subAgentRun),
      recordManifestSnapshot: vi.fn(),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(),
    };
    const generateAgentReply = {
      conduct: vi.fn(() => (async function* empty() {})()),
    };

    await answerModelReply({
      negotiations: { open: vi.fn() },
      runs: runs as never,
      clientPublisher: {
        streamEvent: vi.fn(),
        replyDelta: vi.fn(),
        replyCompleted: vi.fn(),
      } as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: false,
      client,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'hello',
      history: [],
      contextRefs: [],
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
      runtimeClaim: {
        workAreaIds: ['general'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      evaluateSufficiency: {} as never,
      generateAgentReply: generateAgentReply as never,
      promptRunLookup: (() => undefined) as never,
      routeControl,
    });

    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      label: '모델 응답 생성',
      instruction: 'hello',
    }));
    expect(openRouteControlSurfaceNegotiations).toHaveBeenCalledWith(expect.objectContaining({
      client,
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
      routeControl,
      includePermissionGates: true,
    }));
    expect(createRuntimeManifestPreparation).toHaveBeenCalledWith(
      client,
      runs,
      {},
      subAgentRun,
      expect.objectContaining({
        route: 'model_response',
        userRequest: 'hello',
      }),
    );
    expect(consumeLegacyModelReplyStream).toHaveBeenCalledWith(expect.objectContaining({
      client,
      subAgentRun,
      requestRef,
      projectTraceEvents: true,
    }));
    expect(completeModelReplyResponse).toHaveBeenCalledWith(expect.objectContaining({
      client,
      orchestratorRun,
      subAgentRun,
      requestRef,
      reply: '안녕하세요.',
      subAgentCompletion: {
        outputSummary: '모델 응답 생성을 완료했습니다.',
        traceSummary: '모델 응답을 생성했습니다.',
      },
    }));
  });

  it('coordinates model reply collaborators without opening the legacy facade path directly', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const routeControl = PromptRouteControl.fromRouteContract(routeContract);
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const runOpening = { open: vi.fn(() => subAgentRun) };
    const routeControlNegotiation = { open: vi.fn() };
    const runtimePreparation = { prepare: vi.fn(() => prepared) };
    const preExecutionInterruptionResponse = { publish: vi.fn() };
    const answerGeneration = { generate: vi.fn(async () => {}) };

    await ModelReplyResponse.from({
      client,
      negotiations: { open: vi.fn() },
      runs: {} as never,
      clientPublisher: {} as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: false,
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      runOpening,
      routeControlNegotiation,
      runtimePreparation,
      preExecutionInterruptionResponse,
      answerGeneration,
    }).answer({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'hello',
      history: [],
      contextRefs: [],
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
      runtimeClaim: {
        workAreaIds: ['general'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      promptRunLookup: (() => undefined) as never,
      routeControl,
    });

    expect(runOpening.open).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      content: 'hello',
      flowId: 'flow-1',
    }));
    expect(routeControlNegotiation.open).toHaveBeenCalledWith(expect.objectContaining({
      requestRef,
      primaryRun: subAgentRun,
      routeControl,
    }));
    expect(runtimePreparation.prepare).toHaveBeenCalledWith(expect.objectContaining({
      subAgentRun,
      requestRefId: 'req-1',
      userRequest: 'hello',
    }));
    expect(preExecutionInterruptionResponse.publish).not.toHaveBeenCalled();
    expect(answerGeneration.generate).toHaveBeenCalledWith(expect.objectContaining({
      requestRef,
      subAgentRun,
      prepared,
      flowId: 'flow-1',
    }));
  });

  it('re-evaluates the same request with runtime-private HITL context before model execution', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const routeControl = PromptRouteControl.fromRouteContract(routeContract);
    const resumedRun = { ...subAgentRun, id: 'sub-2' };
    const runOpening = { open: vi.fn()
      .mockReturnValueOnce(subAgentRun)
      .mockReturnValueOnce(resumedRun) };
    const runtimePreparation = { prepare: vi.fn()
      .mockReturnValueOnce({
        manifest: {},
        assemblyPlan: {},
        preExecutionBlock: {
          kind: 'request_context',
          summary: '완료 기준이 필요합니다.',
          response: '완료 기준을 알려 주세요.',
          detail: {
            confidence: {
              score: 0.6,
              threshold: 0.75,
              missingContext: ['완료 기준'],
              risks: [],
            },
          },
        },
      })
      .mockReturnValueOnce({ manifest: {}, assemblyPlan: {} }) };
    const preExecutionInterruptionResponse = {
      publish: vi.fn(async () => ({
        kind: 'context_provided' as const,
        contextRequestId: 'context-1',
        response: {
          disposition: 'provided' as const,
          content: '출처와 조사 기간을 포함하면 완료입니다.',
        },
      })),
    };
    const answerGeneration = { generate: vi.fn(async () => {}) };

    await ModelReplyResponse.from({
      client,
      negotiations: { open: vi.fn() },
      runs: {} as never,
      clientPublisher: {} as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: false,
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      contextRequiredWorkflow: {} as never,
      runOpening,
      routeControlNegotiation: { open: vi.fn() },
      runtimePreparation,
      preExecutionInterruptionResponse,
      answerGeneration,
    }).answer({
      requestRef,
      orchestratorRun,
      primaryFlowId: 'flow-1',
      executionScope: {} as never,
      content: '서울시 날씨 조사 계획을 작성해줘.',
      history: [],
      contextRefs: [],
      toolPolicy: {},
      runtimeSandbox: {} as never,
      runtimeClaim: {
        workAreaIds: ['doc'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      promptRunLookup: (() => undefined) as never,
      routeControl,
      runtimeRouteSession: {} as never,
    });

    expect(runtimePreparation.prepare).toHaveBeenCalledTimes(2);
    expect(runtimePreparation.prepare.mock.calls[1]?.[0]).toMatchObject({
      contextRefs: [{
        kind: 'chat_message',
        id: 'context-1',
        label: 'HITL 보완 요구사항',
        content: '출처와 조사 기간을 포함하면 완료입니다.',
      }],
    });
    expect(answerGeneration.generate).toHaveBeenCalledOnce();
    expect(answerGeneration.generate).toHaveBeenCalledWith(expect.objectContaining({
      subAgentRun: resumedRun,
      contextRefs: [expect.objectContaining({ id: 'context-1' })],
    }));
  });
});
