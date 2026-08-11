import { describe, expect, it, vi } from 'vitest';
import { AgentRuntimeContextDisclosureShadowObserver } from './agent-runtime-context-disclosure-shadow-observer.js';

const observation = {
  client: { id: 'socket-1', emit: vi.fn() },
  runId: 'run-1',
  requestRefId: 'request-1',
  requestSummary: 'Select runtime context.',
  workspacePath: '/workspace',
  generateStructuredOutput: { conduct: vi.fn() },
};

const result = {
  index: {
    indexDigest: 'sha256:index',
    sourceRevision: 'workspace:sha256:revision',
    descriptors: [
      {
        id: 'skill:context:123',
        kind: 'skill' as const,
        name: 'Context',
        summary: 'Context selection.',
        tags: ['context'],
        sourceRef: 'secret/path/SKILL.md',
        sourceDigest: 'sha256:skill',
        maxDisclosureLevel: 'body' as const,
        estimatedBodyTokens: 200,
        authorityEffect: 'none' as const,
      },
      {
        id: 'mcp:search:456',
        kind: 'mcp' as const,
        name: 'Search',
        summary: 'Repository search.',
        tags: ['mcp'],
        sourceRef: 'secret/mcp-config.json',
        sourceDigest: 'sha256:mcp',
        maxDisclosureLevel: 'descriptor' as const,
        estimatedBodyTokens: 0,
        authorityEffect: 'none' as const,
      },
    ],
    authorityEffect: 'none' as const,
  },
  recommendation: {
    candidates: [
      {
        candidateId: 'model-candidate-1',
        capabilityId: 'skill:context:123',
        requestedLevel: 'body' as const,
        confidence: 'high' as const,
        reasonSummary: 'private model text must not enter trace',
        evidenceRefs: ['descriptor:skill:context:123'],
      },
    ],
    selector: 'model' as const,
    authorityEffect: 'none' as const,
  },
  admission: {
    decisions: [
      {
        decision: 'admitted' as const,
        candidateId: 'model-candidate-1',
        capabilityId: 'skill:context:123',
        level: 'body' as const,
        sourceRef: 'secret/path/SKILL.md',
        sourceDigest: 'sha256:skill',
        estimatedTokens: 200,
        authorityEffect: 'none' as const,
      },
      {
        decision: 'rejected' as const,
        candidateId: 'model-candidate-2',
        capabilityId: 'mcp:search:456',
        requestedLevel: 'body',
        reason: 'unsupported_disclosure_level' as const,
        authorityEffect: 'none' as const,
      },
    ],
    usage: {
      roundsUsed: 1,
      candidatesConsidered: 2,
      admittedItemCount: 1,
      bodyItemCount: 1,
      estimatedTokens: 200,
    },
    authorityEffect: 'none' as const,
  },
  source: 'report_only' as const,
  authorityEffect: 'none' as const,
};

describe('AgentRuntimeContextDisclosureShadowObserver', () => {
  it('does nothing when the dedicated shadow flag is disabled', () => {
    const conduct = vi.fn();
    const emitRunTrace = vi.fn();
    new AgentRuntimeContextDisclosureShadowObserver({
      enabled: false,
      runs: { emitRunTrace } as never,
      plannerFactory: { create: () => ({ conduct }) },
    }).observe(observation);

    expect(conduct).not.toHaveBeenCalled();
    expect(emitRunTrace).not.toHaveBeenCalled();
  });

  it('records only sanitized report-only counts after an enabled shadow round', async () => {
    const conduct = vi.fn(async () => result);
    const emitRunTrace = vi.fn();
    new AgentRuntimeContextDisclosureShadowObserver({
      enabled: true,
      runs: { emitRunTrace } as never,
      plannerFactory: { create: () => ({ conduct }) },
    }).observe(observation);

    await vi.waitFor(() => expect(emitRunTrace).toHaveBeenCalledOnce());

    expect(conduct).toHaveBeenCalledWith({
      workspaceRoot: '/workspace',
      requestRefId: 'request-1',
      requestSummary: 'Select runtime context.',
      budget: {
        maxRounds: 1,
        maxCandidates: 8,
        maxAdmittedItems: 4,
        maxBodyItems: 2,
        maxEstimatedTokens: 2_000,
      },
    });
    const trace = emitRunTrace.mock.calls[0]?.[1];
    expect(trace).toMatchObject({
      runId: 'run-1',
      runKind: 'orchestrator',
      type: 'context_assembly',
      status: 'success',
      detail: {
        source: 'report_only',
        descriptorCount: 2,
        descriptorCounts: { skill: 1, mcp: 1 },
        selector: 'model',
        candidateCount: 1,
        admittedCount: 1,
        rejectedCount: 1,
        rejectionCounts: { unsupported_disclosure_level: 1 },
        estimatedTokens: 200,
        roundsUsed: 1,
        authorityEffect: 'none',
        rollbackDisposition: 'disable-runtime-context-disclosure-shadow',
      },
    });
    const serialized = JSON.stringify(trace);
    expect(serialized).not.toContain('secret/path');
    expect(serialized).not.toContain('mcp-config');
    expect(serialized).not.toContain('private model text');
    expect(serialized).not.toContain('skill:context:123');
  });

  it('isolates planner failures without exposing error details', async () => {
    const emitRunTrace = vi.fn();
    new AgentRuntimeContextDisclosureShadowObserver({
      enabled: true,
      runs: { emitRunTrace } as never,
      plannerFactory: {
        create: () => ({
          async conduct() {
            throw new Error('credential=should-not-leak /secret/path');
          },
        }),
      },
    }).observe(observation);

    await vi.waitFor(() => expect(emitRunTrace).toHaveBeenCalledOnce());
    const serialized = JSON.stringify(emitRunTrace.mock.calls[0]?.[1]);
    expect(serialized).toContain('shadow_evaluation_failed');
    expect(serialized).not.toContain('should-not-leak');
    expect(serialized).not.toContain('/secret/path');
  });
});
