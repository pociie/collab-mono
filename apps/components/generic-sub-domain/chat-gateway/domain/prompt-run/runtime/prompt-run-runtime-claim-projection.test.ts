import { describe, expect, it } from 'vitest';
import type { PromptRunRuntimeClaimRouteSnapshot } from '../index.js';
import { PromptRunRuntimeAgentClaimSelection, PromptRunRuntimeClaimProjection } from '../index.js';

const routeSnapshot: PromptRunRuntimeClaimRouteSnapshot = {
  id: 'route-1',
  routeKind: 'workspace_edit_plan',
  topology: 'orchestrator_worker',
  selectedAgentIds: ['writer'],
  modelTier: 'default',
  approvalRequired: true,
  requiredContextKinds: [],
  missingContextKinds: [],
};

const runtimeClaim = {
  reason: 'Writer가 front 범주를 담당합니다.',
  flowIds: ['orchestrator-dynamic', 'flow-1'],
  workAreaIds: ['front'],
  agent: {
    agent: {
      id: 'writer',
    },
  },
};

describe('PromptRunRuntimeClaimProjection', () => {
  it('projects runtime claim into orchestrator reasoning text', () => {
    expect(
      PromptRunRuntimeClaimProjection.reasoningMessage({
        routeLabel: '워크스페이스 편집',
        boundFlowIds: ['orchestrator-dynamic', 'flow-1'],
        runtimeClaim,
        agentRuntimeProfileSummary: '프로필을 로드했습니다.',
      }),
    ).toBe(
      [
        '요청을 분석했습니다. 처리 경로: 워크스페이스 편집.',
        '묶을 협업 흐름: orchestrator-dynamic, flow-1.',
        '담당 agent claim: Writer가 front 범주를 담당합니다.',
        '프로필을 로드했습니다.',
        '동적 sub-agent에게 작업을 위임합니다.',
      ].join('\n'),
    );
  });

  it('projects runtime claim into a reasoning trace', () => {
    expect(
      PromptRunRuntimeClaimProjection.reasoningTrace({
        runId: 'orch-1',
        runKind: 'orchestrator',
        routeLabel: '워크스페이스 편집',
        route: 'workspace_edit_plan',
        runtimeRoute: 'workspace_edit_plan',
        routeSnapshot,
        routingContextSummary: { availableAgents: 1 },
        contextEvidenceSettings: { workspace_file: [] },
        boundFlowIds: ['orchestrator-dynamic', 'flow-1'],
        runtimeClaim,
      }),
    ).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'reasoning_delta',
      status: 'running',
      summary: '처리 경로 판단: 워크스페이스 편집 · 협업 흐름 2개 적용',
      detail: {
        route: 'workspace_edit_plan',
        runtimeRoute: 'workspace_edit_plan',
        routeContract: routeSnapshot,
        routingContextSummary: { availableAgents: 1 },
        contextEvidenceSettings: { workspace_file: [] },
        boundFlowIds: ['orchestrator-dynamic', 'flow-1'],
        claimedAgentId: 'writer',
        claimedWorkAreaIds: ['front'],
      },
    });
  });
});

describe('PromptRunRuntimeAgentClaimSelection', () => {
  const entries = [
    { agent: { id: 'planner', name: 'Planner', scope: ['plan'] } },
    { agent: { id: 'frontend', name: 'Frontend', scope: ['front'] } },
    { agent: { id: 'backend', name: 'Backend', scope: ['back'] } },
  ];
  const declarations = [
    {
      id: 'flow-planner-review',
      fromAgentId: 'planner',
      toAgentId: 'reviewer',
      spec: { autoRoute: true },
    },
    {
      id: 'flow-front-back',
      fromAgentId: 'frontend',
      toAgentId: 'backend',
      spec: { autoRoute: true },
    },
    { id: 'flow-disabled', fromAgentId: 'frontend', toAgentId: 'qa', spec: { autoRoute: false } },
  ];

  it('selects the route work area and enabled declaration flows for the claimed agent', () => {
    const claim = PromptRunRuntimeAgentClaimSelection.from({
      route: 'workspace_edit_plan',
      entries,
      declarations,
      profile: { assignedWorkAreaIds: ['front'] },
    }).select();

    expect(claim.agent?.agent.id).toBe('frontend');
    expect(claim.workAreaIds).toEqual(['front']);
    expect(claim.flowIds).toEqual(['orchestrator-dynamic', 'flow-front-back']);
    expect(claim.primaryFlowId).toBe('flow-front-back');
    expect(claim.legacyAutoRouteSelected).toBe(true);
    expect(claim.reason).toContain('Frontend');
  });

  it('falls back to the dynamic flow when no team agent is configured', () => {
    const claim = PromptRunRuntimeAgentClaimSelection.from({
      route: 'status_query',
      entries: [],
      declarations,
    }).select();

    expect(claim.agent).toBeUndefined();
    expect(claim.workAreaIds).toEqual(['plan']);
    expect(claim.flowIds).toEqual(['orchestrator-dynamic']);
    expect(claim.primaryFlowId).toBe('orchestrator-dynamic');
    expect(claim.legacyAutoRouteSelected).toBe(false);
  });

  it('retains the selected auto-route fact when a declaration ID collides with the dynamic sentinel', () => {
    const claim = PromptRunRuntimeAgentClaimSelection.from({
      route: 'workspace_edit_plan',
      entries,
      declarations: [
        {
          id: 'orchestrator-dynamic',
          fromAgentId: 'frontend',
          toAgentId: 'backend',
          spec: { autoRoute: true },
        },
      ],
      profile: { assignedWorkAreaIds: ['front'] },
    }).select();

    expect(claim.flowIds).toEqual(['orchestrator-dynamic']);
    expect(claim.primaryFlowId).toBe('orchestrator-dynamic');
    expect(claim.legacyAutoRouteSelected).toBe(true);
  });
});
