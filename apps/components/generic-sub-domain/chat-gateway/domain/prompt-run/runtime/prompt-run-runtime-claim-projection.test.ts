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
  it('projects runtime claim into execution progress text', () => {
    const executionShape = PromptRunRuntimeClaimProjection.executionShape({
      routingMode: 'single_task',
      routeLabel: '워크스페이스 편집',
      runtimeRoute: 'workspace_edit_plan',
      routeSnapshot,
      runtimeClaim,
    });

    expect(
      PromptRunRuntimeClaimProjection.progressMessages({
        executionShape,
      }),
    ).toEqual([
      '현재 요청은 single_task 모드의 워크스페이스 편집 작업으로 라우팅했습니다.',
      "에이전트 아키텍처는 'Orchestrator-Worker / 설정된 팀 Agent' 실행 구조로 구성했습니다.",
      'Agent Swarm은 선택되지 않아 현재 실행에는 사용하지 않습니다.',
      'Dynamic workflow에서 변경 범위와 검증 기준을 확인해 편집 계획을 준비하고 있습니다.',
    ]);
    expect(executionShape).toMatchObject({
      routingMode: 'single_task',
      dynamicWorkflow: true,
      agentArchitecture: {
        status: 'runtime_only',
        topology: 'orchestrator_worker',
      },
      agentSwarm: { status: 'not_selected' },
    });
  });

  it('projects runtime claim into an execution trace without synthetic display narration', () => {
    const executionShape = PromptRunRuntimeClaimProjection.executionShape({
      routingMode: 'single_task',
      routeLabel: '워크스페이스 편집',
      runtimeRoute: 'workspace_edit_plan',
      routeSnapshot,
      runtimeClaim,
    });
    const executionTrace = PromptRunRuntimeClaimProjection.executionTrace({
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
      executionShape,
    });
    expect(executionTrace).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'routing_decision',
      status: 'success',
      summary: '라우팅 모드: single_task · 워크스페이스 편집',
      detail: {
        route: 'workspace_edit_plan',
        runtimeRoute: 'workspace_edit_plan',
        routeContract: routeSnapshot,
        routingContextSummary: { availableAgents: 1 },
        contextEvidenceSettings: { workspace_file: [] },
        boundFlowIds: ['orchestrator-dynamic', 'flow-1'],
        claimedAgentId: 'writer',
        claimedWorkAreaIds: ['front'],
        executionShape,
      },
    });
    expect(executionTrace.detail).not.toHaveProperty('displayMessages');
  });

  it('does not expose private runtime profile or flow identifiers in progress text', () => {
    const message = PromptRunRuntimeClaimProjection.progressMessages({
      executionShape: PromptRunRuntimeClaimProjection.executionShape({
        routingMode: 'communication',
        routeLabel: '모델 응답 생성',
        runtimeRoute: 'model_response',
        routeSnapshot: { ...routeSnapshot, topology: 'direct' },
        runtimeClaim: { ...runtimeClaim, agent: undefined },
      }),
    }).join('\n');

    expect(message).toContain("'단일 Agent / run-private Dynamic Agent' 실행 구조");
    expect(message).not.toContain('orchestrator-dynamic');
    expect(message).not.toContain('agent claim');
    expect(message).not.toContain('프로필');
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
