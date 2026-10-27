import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import type { PromptRunPublicStatusViewSnapshot } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  PromptRunConsensusTraceEmission,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import { PromptRunConsensusTraceEmission as ConsensusTraceEmission } from '../../../../domain/prompt-run/index.js';
import { StatusReportAnswerGeneration } from './status-report-answer-generation.js';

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
  subAgentRunIds: ['sub-1'],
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

describe('StatusReportAnswerGeneration', () => {
  it('generates a status report from the run snapshot through the legacy stream', async () => {
    const client = { emit: vi.fn() };
    const runs = {
      emitRunTrace: vi.fn(),
      statusSnapshot: vi.fn(() => ({ runs: [] })),
      publicStatusView: vi.fn(snapshot => ({ public: snapshot })),
      updateSubAgentRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
      updateOrchestratorRun: vi.fn(),
      emitConsensusTrace: vi.fn(
        (): PromptRunConsensusTraceEmission => ConsensusTraceEmission.none(),
      ),
    };
    const generatedEvents = (async function* events() {})();
    const generateAgentReply = {
      conduct: vi.fn(() => generatedEvents),
    };
    const consumeLegacyStream = vi.fn(async () => ({
      cancelled: false,
      reply: '현재 실행 중인 작업은 없습니다.',
      subAgentRun,
    }));
    const mergeDynamicWorkflowConsensus = {
      conduct: vi.fn(() => ({
        shouldStop: false,
        shouldRequestContext: false,
        summary: 'proceed',
      })),
    };
    const clientPublisher = {
      streamEvent: vi.fn(),
      replyCompleted: vi.fn(),
    };

    await StatusReportAnswerGeneration.from({
      client,
      runs: runs as never,
      approvals: { pendingApprovals: vi.fn(() => []) },
      clientPublisher: clientPublisher as never,
      agentRuntimeDriverFactory: {} as never,
      mergeDynamicWorkflowConsensus: mergeDynamicWorkflowConsensus as never,
      generateAgentReply: generateAgentReply as never,
      useUnifiedRuntimeDriver: false,
      consumeLegacyStream: consumeLegacyStream as never,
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
    });

    expect(runs.statusSnapshot).toHaveBeenCalledWith([]);
    expect(generateAgentReply.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        system: expect.stringContaining('상태 보고 sub-agent'),
        messages: [expect.objectContaining({ role: 'user' })],
        model: 'gpt-test',
      }),
    );
    expect(consumeLegacyStream).toHaveBeenCalledWith(
      expect.objectContaining({
        events: generatedEvents,
        client,
        subAgentRun,
        requestRef,
      }),
    );
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(
      client,
      subAgentRun,
      expect.objectContaining({
        status: 'completed',
      }),
    );
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(
      client,
      orchestratorRun,
      expect.objectContaining({
        status: 'completed',
        finalAnswer: '현재 실행 중인 작업은 없습니다.',
      }),
    );
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        content: '현재 실행 중인 작업은 없습니다.',
        requestRef,
      }),
    );
  });

  it('settles the legacy status report through the injected response completion collaborator', async () => {
    const client = { emit: vi.fn() };
    const runs = {
      emitRunTrace: vi.fn(),
      statusSnapshot: vi.fn(() => ({ runs: [] })),
      publicStatusView: vi.fn(snapshot => ({ public: snapshot })),
    };
    const generatedEvents = (async function* events() {})();
    const generateAgentReply = {
      conduct: vi.fn(() => generatedEvents),
    };
    const consumeLegacyStream = vi.fn(async () => ({
      cancelled: false,
      reply: '현재 실행 중입니다.',
      subAgentRun,
    }));
    const completeResponse = {
      completeUnified: vi.fn(),
      completeLegacy: vi.fn(),
    };
    const publicStatusView = {
      current: vi.fn(() => publicStatusViewFixture()),
    };

    await StatusReportAnswerGeneration.from({
      client,
      runs: runs as never,
      approvals: { pendingApprovals: vi.fn(() => []) },
      clientPublisher: { streamEvent: vi.fn(), replyCompleted: vi.fn() } as never,
      agentRuntimeDriverFactory: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      generateAgentReply: generateAgentReply as never,
      useUnifiedRuntimeDriver: false,
      consumeLegacyStream: consumeLegacyStream as never,
      completeResponse,
      publicStatusView,
    }).generate({
      requestRef,
      orchestratorRun,
      subAgentRun,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      prepared: { manifest: {}, assemblyPlan: {} } as never,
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
    });

    expect(publicStatusView.current).toHaveBeenCalledOnce();
    expect(runs.statusSnapshot).not.toHaveBeenCalled();
    expect(runs.publicStatusView).not.toHaveBeenCalled();
    expect(completeResponse.completeLegacy).toHaveBeenCalledWith({
      orchestratorRun,
      subAgentRun,
      requestRef,
      taskRef: undefined,
      reply: '현재 실행 중입니다.',
    });
    expect(completeResponse.completeUnified).not.toHaveBeenCalled();
  });

  it('stops after a unified runtime failure without invoking the legacy generator', async () => {
    const client = { emit: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const generateAgentReply = { conduct: vi.fn() };
    const generateRuntimeText = vi.fn(async () => ({
      ok: false as const,
      reason: 'runtime driver unavailable',
      detail: { category: 'driver' },
    }));
    const publicStatusView = { current: vi.fn(() => publicStatusViewFixture()) };
    const generation = StatusReportAnswerGeneration.from({
      client,
      runs: runs as never,
      approvals: { pendingApprovals: vi.fn(() => []) },
      clientPublisher: { streamEvent: vi.fn(), replyCompleted: vi.fn() } as never,
      agentRuntimeDriverFactory: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      generateAgentReply: generateAgentReply as never,
      useUnifiedRuntimeDriver: true,
      generateRuntimeText,
      consumeLegacyStream: vi.fn() as never,
      completeResponse: { completeUnified: vi.fn(), completeLegacy: vi.fn() },
      publicStatusView,
    });

    await expect(
      generation.generate({
        requestRef,
        orchestratorRun,
        subAgentRun,
        teamSettings: { modelProviders: [], modelAuth: [], entries: [], declarations: [] },
        prepared: { manifest: {}, assemblyPlan: {} },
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
        runtimeRouteSession: {},
      } as never),
    ).rejects.toThrow('Unified runtime execution unavailable');

    expect(generateAgentReply.conduct).not.toHaveBeenCalled();
    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        type: 'guardrail',
        summary: 'runtime driver unavailable',
      }),
    );
  });
});

function publicStatusViewFixture(): PromptRunPublicStatusViewSnapshot {
  const now = '2026-07-01T00:00:00.000Z';
  return {
    now,
    counts: {
      activeOrchestratorRuns: 0,
      activeSubAgentRuns: 0,
      pendingApprovals: 0,
      activeNegotiations: 0,
      recentCompleted: 0,
      recentFailed: 0,
    },
    activeTasks: [],
    pendingApprovals: [],
    activeNegotiations: [],
    contextEvidence: {
      schemaVersion: 1,
      generatedAt: now,
      source: 'runtime_inspection',
      summary: {
        requirementCount: 0,
        missingRequirementCount: 0,
        partialRequirementCount: 0,
        satisfiedRequirementCount: 0,
        candidateCount: 0,
        loadedCandidateCount: 0,
        activeContextRequestCount: 0,
        staleNegotiationCount: 0,
        manifestSnapshotCount: 0,
        runTraceEventCount: 0,
        contextRequestedCount: 0,
      },
      requirements: [],
      candidates: [],
      resolutions: [],
      coordinations: [],
      activeNegotiations: [],
      eventSummary: {},
      actions: [],
    },
    recentCompleted: [],
    recentFailed: [],
  };
}
