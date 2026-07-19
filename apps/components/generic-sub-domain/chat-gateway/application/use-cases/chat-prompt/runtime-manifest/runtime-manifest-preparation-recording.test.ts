import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  RuntimeManifestPreparationRecording,
} from './runtime-manifest-preparation-recording.js';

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

const inspection = {
  status: 'warning' as const,
  budget: {
    usedByKind: {},
    exceededKinds: [],
  },
  missingContext: [],
  riskyContext: [],
  misplacedContext: [],
  recommendations: [],
  traceSummary: 'needs review',
};

describe('RuntimeManifestPreparationRecording', () => {
  it('records manifest, traces, manifest patch, handoff reload, and async sufficiency review', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const contextTrace = {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'success',
      summary: 'context sufficient',
    };
    const settlement = {
      manifestSnapshot: vi.fn(() => ({ id: 'manifest-1' })),
      handoffReloadLoadedCommand: vi.fn(() => ({
        workspacePath: '/workspace',
        requestIds: ['handoff-1'],
        loadedByRunId: 'sub-1',
      })),
      traces: vi.fn(() => [{
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'runtime_preparation',
        status: 'success',
        summary: 'prepared',
      }]),
      interruptionState: vi.fn(() => ({
        allowsContextSufficiencyReview: vi.fn(() => true),
        interruptedBeforeContextSufficiencyReview: vi.fn(() => false),
        step: vi.fn(() => ({ kind: 'context_review_allowed' })),
      })),
      manifestPatch: vi.fn(() => ({ manifestSnapshotId: 'manifest-1' })),
      preExecutionBlock: vi.fn(() => undefined),
      preExecutionBlockStep: vi.fn(() => ({ kind: 'absent' })),
      contextSufficiencyReviewRequest: vi.fn(() => ({
        userRequest: 'Answer me',
        agentRole: 'sub_agent',
        loadedContext: [],
        inspection: { status: 'needs_review' },
      })),
      contextSufficiencyTrace: vi.fn(() => contextTrace),
    };
    const runs = {
      recordManifestSnapshot: vi.fn(),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(),
    };
    const handoffReloadRequests = {
      markLoaded: vi.fn(async () => undefined),
    };
    const evaluateSufficiency = {
      conduct: vi.fn(async () => ({ status: 'sufficient' })),
    };

    const result = RuntimeManifestPreparationRecording.from({
      client,
      runs: runs as never,
      handoffReloadRequests: handoffReloadRequests as never,
      evaluateSufficiency: evaluateSufficiency as never,
    }).record({
      subAgentRun,
      settlement: settlement as never,
      workspacePath: '/workspace',
      userRequest: 'Answer me',
      intent: 'model_response',
      inspection,
    });

    expect(result).toEqual({
      preExecutionBlock: undefined,
      interruptedBeforeContextSufficiencyReview: false,
    });
    expect(runs.recordManifestSnapshot).toHaveBeenCalledWith(client, { id: 'manifest-1' });
    expect(handoffReloadRequests.markLoaded).toHaveBeenCalledWith(expect.objectContaining({
      workspacePath: '/workspace',
      requestIds: ['handoff-1'],
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'runtime_preparation',
    }));
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      manifestSnapshotId: 'manifest-1',
    });
    expect(evaluateSufficiency.conduct).toHaveBeenCalledWith(expect.objectContaining({
      userRequest: 'Answer me',
      agentRole: 'sub_agent',
    }));
    await Promise.resolve();
    await Promise.resolve();
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, contextTrace);
  });

  it('skips context sufficiency review when preparation interrupts immediately', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const preExecutionBlock = {
      kind: 'low_confidence',
      summary: 'Needs approval',
      detail: { confidence: 'low' },
    };
    const settlement = {
      manifestSnapshot: vi.fn(() => ({ id: 'manifest-1' })),
      handoffReloadLoadedCommand: vi.fn(() => undefined),
      traces: vi.fn(() => []),
      interruptionState: vi.fn(() => ({
        allowsContextSufficiencyReview: vi.fn(() => false),
        interruptedBeforeContextSufficiencyReview: vi.fn(() => true),
        step: vi.fn(() => ({ kind: 'interrupted_before_context_review' })),
      })),
      manifestPatch: vi.fn(() => ({ manifestSnapshotId: 'manifest-1' })),
      preExecutionBlock: vi.fn(() => preExecutionBlock),
      preExecutionBlockStep: vi.fn(() => ({
        kind: 'present',
        block: preExecutionBlock,
      })),
      contextSufficiencyReviewRequest: vi.fn(),
      contextSufficiencyTrace: vi.fn(),
    };
    const runs = {
      recordManifestSnapshot: vi.fn(),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(),
    };
    const evaluateSufficiency = {
      conduct: vi.fn(),
    };

    const result = RuntimeManifestPreparationRecording.from({
      client,
      runs: runs as never,
      evaluateSufficiency: evaluateSufficiency as never,
    }).record({
      subAgentRun,
      settlement: settlement as never,
      inspection: {
        ...inspection,
        status: 'insufficient',
      },
    });

    expect(result).toEqual({
      preExecutionBlock,
      interruptedBeforeContextSufficiencyReview: true,
    });
    expect(evaluateSufficiency.conduct).not.toHaveBeenCalled();
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      manifestSnapshotId: 'manifest-1',
    });
  });
});
