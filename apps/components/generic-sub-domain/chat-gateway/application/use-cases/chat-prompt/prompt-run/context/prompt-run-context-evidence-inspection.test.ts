import { describe, expect, it } from 'vitest';
import type {
  CoordinationRequest,
  CoordinationNegotiationSessionRecord,
} from '../../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type { RuntimeManifestSnapshot } from '../../../../../domain/prompt-run/index.js';
import type { RunStatusSnapshot } from '../../../../../domain/prompt-run/index.js';
import { inspectPromptRunContextEvidence } from './prompt-run-context-evidence-inspection.js';

function trace(overrides: Partial<RunTraceEvent>): RunTraceEvent {
  return {
    id: 'trace-1',
    runId: 'orch-1',
    runKind: 'orchestrator',
    ts: 1000,
    type: 'routing_decision',
    status: 'success',
    summary: 'routing',
    ...overrides,
  };
}

function orchestrator(overrides: Partial<OrchestratorRun> = {}): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: 'metrix observer 리팩토링 계획을 작성해줘',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['sub-1'],
    createdAt: 1000,
    ...overrides,
  };
}

function subAgent(overrides: Partial<SubAgentRun> = {}): SubAgentRun {
  return {
    id: 'sub-1',
    orchestratorRunId: 'orch-1',
    label: 'Planner',
    purpose: '계획 작성',
    instruction: 'context evidence 확인',
    status: 'running',
    contextRefs: [],
    createdAt: 1000,
    ...overrides,
  };
}

function manifest(overrides: Partial<RuntimeManifestSnapshot> = {}): RuntimeManifestSnapshot {
  return {
    id: 'manifest-1',
    runId: 'sub-1',
    skills: [],
    mcps: [],
    initScripts: [],
    loadedContext: [],
    ...overrides,
  };
}

function negotiation(
  overrides: Partial<CoordinationNegotiationSessionRecord> = {},
): CoordinationNegotiationSessionRecord {
  return {
    id: 'nego-1',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    kind: 'context_request',
    status: 'open',
    title: '추가 컨텍스트 필요',
    summary: 'plan/front/test 자료가 필요합니다.',
    decisionOwner: 'user',
    participants: [],
    rounds: [],
    responses: [],
    recommendedAction: 'request_context',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

function coordinationFrom(session: CoordinationNegotiationSessionRecord): CoordinationRequest {
  return {
    id: session.id,
    orchestratorRunId: session.orchestratorRunId,
    subAgentRunIds: session.subAgentRunIds,
    requestRefId: session.requestRefId,
    kind: session.kind,
    status: session.status,
    title: session.title,
    summary: session.summary,
    requiredDecision: 'user',
    proposals: [],
    responses: session.responses,
    recommendedAction: session.recommendedAction,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    resolvedAt: session.resolvedAt,
  };
}

function snapshot(overrides: Partial<RunStatusSnapshot> = {}): RunStatusSnapshot {
  return {
    now: '2026-06-29T00:00:00.000Z',
    activeOrchestratorRuns: [],
    activeSubAgentRuns: [],
    recentCompletedOrchestratorRuns: [],
    recentCompletedSubAgentRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {},
    manifestsById: {},
    pendingApprovals: [],
    activeCoordinations: [],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
    ...overrides,
  };
}

describe('prompt run context evidence inspection', () => {
  it('projects route contract context requirements into runtime inspection evidence', () => {
    const routeTrace = trace({
      detail: {
        routeContract: {
          id: 'route-1',
          routeKind: 'workflow_management',
          topology: 'single_agent',
          selectedAgents: [],
          contextPlan: {
            requiredKinds: ['plan', 'workspace_directory', 'test'],
            missingKinds: ['plan', 'test'],
            loadedKinds: ['workspace_directory'],
          },
          trace: {
            reasoning: 'metrix observer 작업은 plan/workspace_directory/test 근거가 필요합니다.',
          },
        },
      },
    });

    const projection = inspectPromptRunContextEvidence(
      snapshot({
        activeOrchestratorRuns: [orchestrator()],
        activeSubAgentRuns: [subAgent()],
        tracesByRunId: { 'orch-1': [routeTrace] },
        manifestsById: {
          'manifest-1': manifest({
            loadedContext: [
              { kind: 'workspace_directory', label: 'Frontend workspace', path: 'apps/web' },
            ],
          }),
        },
      }),
    );

    expect(projection.summary).toMatchObject({
      requirementCount: 3,
      missingRequirementCount: 2,
      satisfiedRequirementCount: 1,
    });
    expect(projection.requirements.map(item => [item.kind, item.status])).toEqual([
      ['plan', 'missing'],
      ['workspace_directory', 'satisfied'],
      ['test', 'missing'],
    ]);
    expect(projection.candidates.some(item => item.requirementId === 'requirement-plan')).toBe(
      true,
    );
    expect(projection.actions.map(item => item.id)).toContain('context-plan');
  });

  it('marks coordination responses as failed continuation evidence when the original run still ends with missing context', () => {
    const session = negotiation({
      status: 'resolved',
      updatedAt: 3000,
      resolvedAt: 3000,
      responses: [
        {
          id: 'response-1',
          responderId: 'user-1',
          response: { direction: 'docs/plan 과 metrix-observer public report를 참고해줘.' },
          createdAt: 2500,
        },
      ],
    });

    const projection = inspectPromptRunContextEvidence(
      snapshot({
        recentCompletedOrchestratorRuns: [
          orchestrator({
            status: 'completed',
            completedAt: 3100,
            finalAnswer: '필수 컨텍스트가 부족합니다: plan, front, test.',
          }),
        ],
        recentCompletedSubAgentRuns: [subAgent({ status: 'completed', completedAt: 3100 })],
        tracesByRunId: {
          'sub-1': [
            trace({
              id: 'trace-guardrail',
              runId: 'sub-1',
              runKind: 'sub_agent',
              ts: 3200,
              type: 'guardrail',
              summary: 'Coordination resolved: request_context',
            }),
          ],
        },
        recentResolvedNegotiationSessions: [session],
        recentResolvedCoordinations: [coordinationFrom(session)],
      }),
    );

    expect(projection.coordinations).toEqual([
      expect.objectContaining({
        id: 'nego-1',
        responseCount: 1,
        continuationStatus: 'failed',
      }),
    ]);
    expect(projection.summary.staleNegotiationCount).toBe(1);
    expect(projection.actions.map(item => item.id)).toContain('coordination-nego-1');
  });

  it('uses context evidence sources captured from runtime team settings before fallback candidates', () => {
    const routeTrace = trace({
      detail: {
        routeContract: {
          id: 'route-1',
          routeKind: 'workflow_management',
          topology: 'single_agent',
          selectedAgents: [],
          contextPlan: {
            requiredKinds: ['plan'],
            missingKinds: ['plan'],
            loadedKinds: [],
          },
          trace: {
            reasoning: '계획 문서 근거가 필요합니다.',
          },
        },
        contextEvidenceSettings: {
          plan: [
            {
              kind: 'workspace_file',
              path: 'docs/plan/observer/context-evidence-metrix-observer-plan.md',
              label: 'Observer context evidence plan',
              confidence: 0.95,
            },
          ],
        },
      },
    });

    const projection = inspectPromptRunContextEvidence(
      snapshot({
        tracesByRunId: { 'orch-1': [routeTrace] },
      }),
    );

    expect(projection.candidates).toEqual([
      expect.objectContaining({
        requirementId: 'requirement-plan',
        kind: 'workspace_file',
        label: 'Observer context evidence plan',
        path: 'docs/plan/observer/context-evidence-metrix-observer-plan.md',
        confidence: 0.95,
      }),
    ]);
  });

  it('treats continuation_loaded traces as resolved coordination continuation evidence', () => {
    const session = negotiation({
      status: 'resolved',
      updatedAt: 3000,
      resolvedAt: 3000,
      responses: [
        {
          id: 'response-1',
          responderId: 'user-1',
          response: { direction: '계획 문서를 근거로 이어가줘.' },
          createdAt: 2500,
        },
      ],
    });

    const projection = inspectPromptRunContextEvidence(
      snapshot({
        recentCompletedOrchestratorRuns: [
          orchestrator({
            status: 'completed',
            completedAt: 3300,
            finalAnswer: '조정 응답을 보완 컨텍스트로 반영했습니다.',
          }),
        ],
        recentCompletedSubAgentRuns: [subAgent({ status: 'completed', completedAt: 3300 })],
        tracesByRunId: {
          'sub-1': [
            trace({
              id: 'trace-continuation',
              runId: 'sub-1',
              runKind: 'sub_agent',
              ts: 3200,
              type: 'continuation_loaded',
              status: 'success',
              summary: 'Coordination response loaded as continuation evidence: nego-1',
            }),
          ],
        },
        recentResolvedNegotiationSessions: [session],
        recentResolvedCoordinations: [coordinationFrom(session)],
      }),
    );

    expect(projection.coordinations).toEqual([
      expect.objectContaining({
        id: 'nego-1',
        responseCount: 1,
        continuationStatus: 'completed',
      }),
    ]);
    expect(projection.summary.staleNegotiationCount).toBe(0);
    expect(projection.actions.map(item => item.id)).not.toContain('coordination-nego-1');
  });

  it('marks configured candidates loaded when context evidence materialization trace is present', () => {
    const routeTrace = trace({
      detail: {
        routeContract: {
          id: 'route-1',
          routeKind: 'workflow_management',
          topology: 'single_agent',
          selectedAgents: [],
          contextPlan: {
            requiredKinds: ['plan'],
            missingKinds: ['plan'],
            loadedKinds: [],
          },
          trace: {
            reasoning: '계획 문서 근거가 필요합니다.',
          },
        },
        contextEvidenceSettings: {
          plan: [
            {
              kind: 'workspace_file',
              path: 'docs/plan/observer/context-evidence-metrix-observer-plan.md',
              label: 'Observer context evidence plan',
            },
          ],
        },
      },
    });
    const materializedTrace = trace({
      id: 'trace-materialized',
      ts: 1500,
      type: 'context_assembly',
      status: 'success',
      summary: 'context evidence materialized 1/1 candidates',
      detail: {
        kind: 'context_evidence_materialized',
        decisions: [
          {
            requirementKind: 'plan',
            sourceKind: 'workspace_file',
            label: 'Observer context evidence plan',
            status: 'loaded',
            path: 'docs/plan/observer/context-evidence-metrix-observer-plan.md',
          },
        ],
      },
    });

    const projection = inspectPromptRunContextEvidence(
      snapshot({
        tracesByRunId: { 'orch-1': [routeTrace, materializedTrace] },
      }),
    );

    expect(projection.requirements).toEqual([
      expect.objectContaining({
        kind: 'plan',
        status: 'satisfied',
      }),
    ]);
    expect(projection.candidates).toEqual([
      expect.objectContaining({
        requirementId: 'requirement-plan',
        kind: 'workspace_file',
        materializationStatus: 'loaded',
      }),
    ]);
    expect(projection.resolutions).toEqual([
      expect.objectContaining({
        requirementId: 'requirement-plan',
        nextAction: 'continue',
      }),
    ]);
  });
});
