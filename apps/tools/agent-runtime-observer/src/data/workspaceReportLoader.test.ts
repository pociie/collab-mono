import { describe, expect, it } from 'vitest';
import { adaptContextEvidenceReport, adaptRefactorCouplingReport } from './workspaceReportLoader';

describe('workspace report adapters', () => {
  it('maps refactor coupling report modules without creating runtime data', () => {
    const modules = adaptRefactorCouplingReport({
      modules: [
        {
          id: '@collab/app-chat-gateway',
          packageName: '@collab/app-chat-gateway',
          root: 'apps/services/chat-gateway',
          score: 73,
          fanIn: 2,
          fanOut: 8,
          instability: 0.8,
          circularDependencyCount: 1,
          hotspotCount: 4,
          fileCount: 20,
          testFileCount: 5,
          fitnessStatus: 'warn',
          compatibilityWrapperCount: 2,
          deprecatedAliasCount: 1,
        },
      ],
    });

    expect(modules).toHaveLength(1);
    expect(modules[0]).toMatchObject({
      id: '@collab/app-chat-gateway',
      name: '@collab/app-chat-gateway',
      path: 'apps/services/chat-gateway',
      moduleScore: 73,
      fanIn: 2,
      fanOut: 8,
      instability: 0.8,
      hasCycle: true,
      hotspot: 4,
      testFileCount: 5,
      testRatio: 0.25,
      fitnessStatus: 'warn',
      compatibilityWrapperCount: 2,
      deprecatedAliasCount: 1,
    });
  });

  it('projects context evidence into trace, coordination, and workflow profile data', () => {
    const projection = adaptContextEvidenceReport({
      generatedAt: '2026-07-09T00:00:00.000Z',
      summary: {
        contextRequestedCount: 2,
      },
      routeContract: {
        id: 'route-1',
        routeKind: 'multi_agent',
        topology: 'fanout_review',
        selectedAgents: [{ agentId: 'static-analysis' }, { agentId: 'test-writer' }],
        modelSelection: {
          providerId: 'codex',
          modelId: 'gpt-5.5',
        },
        toolPolicy: {
          workspaceEdit: 'disabled',
        },
        approvalPolicy: {
          required: true,
          approvalKind: 'workspace_edit',
          reason: 'route requires approval',
        },
        contextPlan: {
          missingKinds: ['runtime_trace', 'static_report'],
        },
        trace: {
          confidence: 0.64,
          reasoning: 'runtime evidence is incomplete',
        },
      },
      runtimeQuality: {
        pendingProposalCount: 1,
      },
      eventSummary: {
        verification: 3,
      },
      requirements: [
        { id: 'requirement-runtime', kind: 'runtime_trace', reason: 'runtime trace is needed' },
      ],
      candidates: [
        {
          id: 'candidate-static',
          kind: 'metric_report',
          label: 'Static report',
          sourceRef: 'metrics/refactor.json',
        },
      ],
      coordinations: [
        {
          id: 'coord-1',
          kind: 'context_request',
          status: 'open',
          title: 'Collect runtime trace',
          unresolvedReason: 'Trace report is missing.',
          recommendedAction: 'request_trace',
          responseCount: 0,
        },
      ],
      actions: [
        {
          id: 'context-plan',
          priority: 'now',
          source: 'Context',
          title: 'Runtime trace missing',
          detail: 'Attach runtime trace before refactor.',
          action: 'Attach runtime trace before refactor.',
        },
      ],
    });

    expect(projection.traces.map(trace => trace.type)).toEqual([
      'routing_decision',
      'context_inspection',
      'context_sufficiency',
      'confidence',
      'verification',
    ]);
    expect(
      projection.traces.find(trace => trace.type === 'context_inspection')?.detail,
    ).toMatchObject({
      status: 'insufficient',
      recommendations: ['Attach runtime trace before refactor.'],
      missingContext: [{ code: 'missing-runtime_trace' }, { code: 'missing-static_report' }],
    });
    expect(projection.traces.find(trace => trace.type === 'confidence')?.detail).toMatchObject({
      score: 0.64,
      threshold: 0.75,
      decision: 'request_context',
      recommendedAgents: ['static-analysis', 'test-writer'],
    });
    expect(projection.manifests).toHaveLength(1);
    expect(projection.manifests[0]).toMatchObject({
      id: 'route-1',
      providerId: 'codex',
      model: 'gpt-5.5',
      loadedContext: [
        { kind: 'runtime_trace', label: 'requirement-runtime' },
        { kind: 'metric_report', label: 'Static report', path: 'metrics/refactor.json' },
      ],
    });
    expect(projection.approvals).toHaveLength(1);
    expect(projection.approvals[0]).toMatchObject({
      id: 'context-report-approval-policy',
      title: 'Route approval policy',
      summary: 'route requires approval',
      status: 'pending',
    });
    expect(projection.coordinations).toHaveLength(1);
    expect(projection.coordinations[0]).toMatchObject({
      id: 'coord-1',
      status: 'open',
      title: 'Collect runtime trace',
      summary: 'Trace report is missing.',
      recommendedAction: 'request_trace',
    });
    expect(projection.qualityProfiles[0]).toMatchObject({
      urgentSignals: [
        { metricId: 'workflow.context_requested_count', status: 'warn', currentValue: 2 },
        { metricId: 'workflow.pending_proposal_count', status: 'warn', currentValue: 1 },
      ],
      pendingProposals: [
        expect.objectContaining({
          id: 'context-plan',
          targetKind: 'Context',
          confidence: 85,
        }),
      ],
    });
  });
});
