import { describe, expect, it } from 'vitest';
import { PromptRunOrchestrationTracePlan } from './prompt-run-orchestration-trace-plan.js';

describe('PromptRunOrchestrationTracePlan', () => {
  it('collects optional context assembly traces into a single plan', () => {
    const traces = PromptRunOrchestrationTracePlan.contextAssemblyTraces({
      runId: 'orch-1',
      runKind: 'orchestrator',
      contextEvidence: {
        routeContext: {
          id: 'route-1',
          requiredKinds: ['workspace_file'],
          missingKinds: ['workspace_file'],
        },
        refs: [{ kind: 'workspace_file', name: 'README.md', path: 'README.md' }],
        decisions: [
          {
            requirementKind: 'workspace_file',
            sourceKind: 'workspace_setting',
            label: 'README.md',
            status: 'loaded',
            reason: 'Loaded.',
            contextRefKind: 'workspace_file',
            path: 'README.md',
          },
        ],
      },
      structuredRouteDecision: {
        kind: 'fallback',
        routeSnapshot: {
          id: 'route-1',
          routeKind: 'model_response',
          topology: 'orchestrator_worker',
          classifier: 'deterministic',
          confidence: 0.5,
          evidenceRefs: [],
          policyRuleIds: [],
        },
        error: 'router unavailable',
      },
      artifactOverride: {
        overrideSource: 'compiled-artifact-overrides-team-settings',
        diagnostics: [],
      },
      compactedKinds: ['workspace_file'],
    });

    expect(traces.map(trace => trace.type)).toEqual([
      'context_assembly',
      'routing_decision',
      'context_compaction',
    ]);
  });

  it('plans runtime claim progress and execution trace together', () => {
    const plan = PromptRunOrchestrationTracePlan.runtimeClaimExecution({
      runId: 'orch-1',
      runKind: 'orchestrator',
      routeLabel: '모델 응답',
      routingMode: 'communication',
      route: 'model_response',
      runtimeRoute: 'model_response',
      routeSnapshot: {
        id: 'route-1',
        routeKind: 'model_response',
        topology: 'orchestrator_worker',
        selectedAgentIds: ['writer'],
        approvalRequired: false,
        requiredContextKinds: [],
        missingContextKinds: [],
      },
      routingContextSummary: { agents: 1 },
      contextEvidenceSettings: {},
      boundFlowIds: ['orchestrator-dynamic'],
      runtimeClaim: {
        reason: 'Dynamic Agent가 처리합니다.',
        flowIds: ['orchestrator-dynamic'],
        workAreaIds: [],
      },
    });

    expect(plan.progressMessages).toEqual([
      '현재 요청은 communication 모드의 모델 응답 작업으로 라우팅했습니다.',
      "에이전트 아키텍처는 'Orchestrator-Worker / run-private Dynamic Agent' 실행 구조로 구성했습니다.",
      'Agent Swarm은 선택되지 않아 현재 실행에는 사용하지 않습니다.',
      'Dynamic workflow에서 연결된 컨텍스트를 바탕으로 답변을 생성하고 있습니다.',
    ]);
    expect(plan.progressMessages.join('\n')).not.toContain('agent claim');
    expect(plan.executionShape).toMatchObject({
      routingMode: 'communication',
      dynamicWorkflow: true,
      agentSwarm: { status: 'not_selected' },
    });
    expect(plan.trace).toMatchObject({
      type: 'routing_decision',
      status: 'success',
    });
  });
});
