import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  PromptRunConsensusTraceEmission,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunConsensusTraceEmission as ConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';
import {
  answerStatusReport,
  StatusReportResponse,
} from './status-report-response.js';
import {
  consumeLegacyModelReplyStream,
} from '../model-reply/legacy-model-reply-stream.js';
import {
  createRuntimeManifestPreparation,
} from '../runtime-manifest/runtime-manifest-preparation.js';

vi.mock('../runtime-manifest/runtime-manifest-preparation.js', () => ({
  createRuntimeManifestPreparation: vi.fn(() => ({
    manifest: {},
    assemblyPlan: {},
  })),
}));

vi.mock('../model-reply/legacy-model-reply-stream.js', () => ({
  consumeLegacyModelReplyStream: vi.fn(async (input: { subAgentRun: SubAgentRun }) => ({
    cancelled: false,
    reply: '현재 실행 중인 작업은 없습니다.',
    subAgentRun: input.subAgentRun,
  })),
}));

vi.mock('../runtime-text/runtime-text-response-generation.js', () => ({
  generateRuntimeTextResponse: vi.fn(),
}));

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Status',
  excerpt: 'status',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'status',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '작업 상태 보고',
  purpose: 'report',
  instruction: 'status',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('answerStatusReport', () => {
  it('answers a status report from the run registry snapshot through the legacy stream path', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const runs = {
      createSubAgentRun: vi.fn(() => subAgentRun),
      recordManifestSnapshot: vi.fn(),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
      updateOrchestratorRun: vi.fn(),
      publicStatusView: vi.fn(snapshot => ({ public: snapshot })),
      statusSnapshot: vi.fn(() => ({ runs: [] })),
      emitConsensusTrace: vi.fn((): PromptRunConsensusTraceEmission => ConsensusTraceEmission.none()),
    };
    const clientPublisher = {
      streamEvent: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
    };
    const mergeDynamicWorkflowConsensus = {
      conduct: vi.fn(() => ({
        shouldStop: false,
        shouldRequestContext: false,
        summary: 'proceed',
      })),
    };

    await answerStatusReport({
      approvals: { pendingApprovals: vi.fn(() => []) },
      negotiations: { open: vi.fn() },
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      mergeDynamicWorkflowConsensus: mergeDynamicWorkflowConsensus as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: false,
      client,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'status',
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
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'status',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      evaluateSufficiency: {} as never,
      generateAgentReply: {
        conduct: vi.fn(),
      } as never,
    });

    expect(createRuntimeManifestPreparation).toHaveBeenCalledWith(
      client,
      runs,
      {},
      subAgentRun,
      expect.objectContaining({
        route: 'status_query',
        userRequest: 'status',
      }),
    );
    expect(consumeLegacyModelReplyStream).toHaveBeenCalledWith(expect.objectContaining({
      client,
      subAgentRun,
      requestRef,
    }));
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      output: expect.objectContaining({
        content: '현재 실행 중인 작업은 없습니다.',
      }),
    }));
    expect(mergeDynamicWorkflowConsensus.conduct).toHaveBeenCalledWith(expect.objectContaining({
      route: 'model_response',
      baseAnswer: '현재 실행 중인 작업은 없습니다.',
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
      finalAnswer: '현재 실행 중인 작업은 없습니다.',
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: '현재 실행 중인 작업은 없습니다.',
      requestRef,
    }));
  });

  it('coordinates status report collaborators through the response object', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const runOpening = { open: vi.fn(() => subAgentRun) };
    const runtimePreparation = { prepare: vi.fn(() => prepared) };
    const preExecutionInterruptionResponse = { publish: vi.fn() };
    const answerGeneration = { generate: vi.fn(async () => {}) };

    await StatusReportResponse.from({
      client,
      approvals: { pendingApprovals: vi.fn(() => []) },
      negotiations: { open: vi.fn() },
      runs: {} as never,
      clientPublisher: {} as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: false,
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      runOpening,
      runtimePreparation,
      preExecutionInterruptionResponse,
      answerGeneration,
    }).answer({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'status',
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
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'status',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
    });

    expect(runOpening.open).toHaveBeenCalledWith({
      orchestratorRun,
      contextRefs: [],
      providerId: undefined,
      model: undefined,
      flowId: 'flow-1',
    });
    expect(runtimePreparation.prepare).toHaveBeenCalledWith(expect.objectContaining({
      subAgentRun,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'status',
    }));
    expect(preExecutionInterruptionResponse.publish).not.toHaveBeenCalled();
    expect(answerGeneration.generate).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      subAgentRun,
      requestRef,
      prepared,
    }));
  });
});
