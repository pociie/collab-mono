import { describe, expect, it } from 'vitest';
import {
  PromptRunOrchestrationTracePlan,
} from './prompt-run-orchestration-trace-plan.js';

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
        decisions: [{
          requirementKind: 'workspace_file',
          sourceKind: 'workspace_setting',
          label: 'README.md',
          status: 'loaded',
          reason: 'Loaded.',
          contextRefKind: 'workspace_file',
          path: 'README.md',
        }],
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

  it('plans runtime claim reasoning message and trace together', () => {
    const plan = PromptRunOrchestrationTracePlan.runtimeClaimReasoning({
      runId: 'orch-1',
      runKind: 'orchestrator',
      routeLabel: '모델 응답',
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
      agentRuntimeProfileSummary: '프로필을 로드했습니다.',
    });

    expect(plan.message).toContain('담당 agent claim: Dynamic Agent가 처리합니다.');
    expect(plan.trace).toMatchObject({
      type: 'reasoning_delta',
      status: 'running',
    });
  });
});
