import { describe, expect, it } from 'vitest';
import { RunQualityObservationProjection } from './run-quality-observation-projection.js';

describe('RunQualityObservationProjection', () => {
  it('projects sub-agent run traces into workflow quality observation', () => {
    const observation = RunQualityObservationProjection.subAgent({
      run: {
        id: 'sub-run-1',
        flowId: 'flow-1',
        createdAt: 1000,
        startedAt: 1500,
        completedAt: 4500,
        contextRefs: [{ id: 'ctx-1' }, { id: 'ctx-2' }],
        output: { data: { approvalId: 'approval-1', gate: 'workspace' } },
      },
      status: 'waiting_approval',
      dynamicFlowId: 'dynamic-flow',
      now: 9000,
      latestConfidenceTrace: {
        runId: 'sub-run-1',
        ts: 2000,
        type: 'confidence',
        status: 'failed',
        summary: 'low confidence',
        detail: {
          score: 0.42,
          threshold: 0.8,
          decision: 'request_context',
          lowConfidenceAction: 'request_context',
        },
      },
      traces: [{
        runId: 'sub-run-1',
        ts: 2000,
        type: 'confidence',
        status: 'failed',
        summary: 'low confidence',
        detail: { score: 0.42, threshold: 0.8, decision: 'request_context' },
      }, {
        runId: 'sub-run-1',
        ts: 2100,
        type: 'routing_decision',
        status: 'success',
        summary: 'route selected',
        detail: {
          routeContract: {
            routeKind: 'workspace_edit',
            topology: 'parallel_agents',
            selectedAgents: [{ agentId: 'agent-a' }, { agentId: 'agent-b' }],
	            trace: { classifier: 'policy', policyRuleIds: ['rule-1', 'rule-2'] },
	            contextPlan: { missingKinds: ['workspace_file'] },
	            governanceOutcome: {
	              allowed: false,
	              status: 'blocked',
	              blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
	              stopCondition: '워크스페이스 쓰기 권한이 없습니다.',
	              requiredActions: ['resolve_policy:workspace-write-requires-access'],
	            },
	            skillPackagePlanning: {
	              permissionBoundary: 'planning_only_no_runtime_permission',
	              selectedSkillIds: ['loop-operation'],
	            },
	          },
	          validationEvidencePresent: false,
	          fallbackRouteKind: 'model_response',
	          repeatedStopFingerprint: 'route-blocked:workspace-write',
	          budgetStopReason: 'maximum_review_rounds_exhausted',
	          reviewerDisagreementCount: 1,
	          requiredNextAction: 'Request workspace write approval.',
	          resumeEvidenceRefs: ['approval:workspace-write'],
	          rollbackNote: 'Return to planning-only route.',
	        },
	      }, {
        runId: 'sub-run-1',
        ts: 2200,
        type: 'handoff',
        status: 'success',
        summary: 'handoff package',
        detail: {
          handoffPackage: {
            id: 'handoff-1',
            initialContextRefs: [{ kind: 'workspace_file' }],
            continuationStateId: 'state-1',
            context: {
              reusable: ['ctx-1', 'ctx-2'],
              neverPropagate: ['stale'],
            },
            diagnosis: {
              rejectedApproaches: ['old plan'],
            },
            revision: 'rev-1',
            status: 'needs_context',
          },
        },
      }, {
        runId: 'sub-run-1',
        ts: 2300,
        type: 'handoff_context_filtered',
        status: 'success',
        summary: 'filtered stale context',
        detail: { removedRefs: 3 },
      }, {
        runId: 'sub-run-1',
        ts: 2400,
        type: 'continuation_loaded',
        status: 'success',
        summary: 'continuation loaded',
      }, {
        runId: 'sub-run-1',
        ts: 2500,
        type: 'handoff_revision_recorded',
        status: 'success',
        summary: 'revision recorded',
      }, {
        runId: 'sub-run-1',
        ts: 2600,
        type: 'context_compaction',
        status: 'running',
        summary: 'budget warning',
      }, {
        runId: 'sub-run-1',
        ts: 2700,
        type: 'context_assembly',
        status: 'running',
        summary: 'assembly',
        detail: {
          skillLoads: [
            { name: 'missing-skill' },
            { name: 'policy-blocked', status: 'blocked_by_policy' },
            { name: 'resolved', packageRef: 'pkg' },
          ],
          mcpLoads: [
            { requiresApproval: true },
            {
              capabilitySnapshot: {
                descriptorHash: 'next',
                approvedDescriptorHash: 'prev',
              },
            },
          ],
        },
      }, {
        runId: 'sub-run-1',
        ts: 2800,
        type: 'guardrail',
        status: 'failed',
        summary: 'validateHandoffPackage failed',
        detail: {
          requiredApprovals: ['shell.exec'],
          blockedCapabilities: ['network'],
          hookCount: 2,
          durationMs: 40,
        },
      }, {
        runId: 'sub-run-1',
        ts: 2900,
        type: 'tool_call',
        status: 'success',
        summary: 'tool call',
      }, {
        runId: 'sub-run-1',
        ts: 3000,
        type: 'web_fetch',
        status: 'failed',
        summary: 'web fetch failed',
      }, {
        runId: 'sub-run-1',
        ts: 3100,
        type: 'reasoning_delta',
        status: 'running',
        summary: 'reasoning',
      }],
    });

    expect(observation).toMatchObject({
      runId: 'sub-run-1',
      declarationId: 'flow-1',
      capturedAt: new Date(9000),
      confidence: {
        score: 0.42,
        threshold: 0.8,
        decision: 'request_context',
        lowConfidenceAction: 'request_context',
        recovered: false,
      },
      context: {
        loadedContextCount: 2,
        handoffPackageCount: 1,
        missingHandoffPackageCount: 0,
        continuationStateLoadedCount: 1,
        handoffPackageCreatedCount: 1,
        staleContextRejectedCount: 3,
        reusedContextRefCount: 2,
        rejectedApproachAvoidedCount: 1,
        handoffRevisionCount: 1,
        evidenceGateMissingCount: 2,
        operatorInterventionCount: 0,
        handoffContextKinds: ['workspace_file'],
        overBudgetWarnings: 1,
      },
      policy: {
        runtimeHookBlocks: 1,
        runtimeHookWarnings: 0,
        approvalDecisionCount: 2,
        requiredApprovals: ['workspace.edit', 'shell.exec'],
        blockedCapabilities: ['network'],
        unresolvedSkillRefs: 1,
        riskyMcpApprovals: 2,
        runtimeHookDispatches: 2,
        runtimeHookDurationMs: 40,
        routeKind: 'workspace_edit',
        routeTopology: 'parallel_agents',
        routeClassifier: 'policy',
        selectedAgentCount: 2,
        selectedAgentIds: ['agent-a', 'agent-b'],
	        routingPolicyAdjustmentCount: 2,
	        missingContextKindCount: 1,
	        routeGovernanceStatus: 'blocked',
	        routeGovernanceAllowed: false,
	        blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
	        stopCondition: '워크스페이스 쓰기 권한이 없습니다.',
	        requiredNextAction: 'Request workspace write approval.',
	        routeRequiredActions: ['resolve_policy:workspace-write-requires-access'],
	        validationEvidencePresent: false,
	        fallbackRouteKind: 'model_response',
	        repeatedStopFingerprint: 'route-blocked:workspace-write',
	        budgetStopReason: 'maximum_review_rounds_exhausted',
	        reviewerDisagreementCount: 1,
	        resumeEvidenceRefs: ['approval:workspace-write'],
	        rollbackNote: 'Return to planning-only route.',
	        planningOnlySkillPackageRefs: ['loop-operation'],
	      },
      spans: {
        agentTurns: 1,
        toolCalls: 2,
        failedToolCalls: 1,
        handoffs: 1,
        guardrailRejections: 2,
        totalTokens: 0,
        durationMs: 3000,
        reasoningSteps: 1,
      },
      outcome: 'approval_required',
    });
  });

  it('projects orchestrator consensus observation and skips runs without consensus evidence', () => {
    const withoutConsensus = RunQualityObservationProjection.orchestratorStep({
      run: {
        id: 'orch-run-1',
        boundFlowIds: ['flow-1'],
        subAgentRunIds: ['sub-1', 'sub-2'],
        createdAt: 1000,
        completedAt: 2000,
        contextRefs: [],
      },
      status: 'completed',
      traces: [],
      dynamicFlowId: 'dynamic-flow',
    });

    expect(withoutConsensus).toEqual({
      kind: 'skipped',
      reason: 'missing_consensus',
    });

    const observationStep = RunQualityObservationProjection.orchestratorStep({
      run: {
        id: 'orch-run-1',
        boundFlowIds: ['flow-1'],
        subAgentRunIds: ['sub-1', 'sub-2'],
        createdAt: 1000,
        startedAt: 1000,
        completedAt: 2500,
        contextRefs: [],
      },
      status: 'completed',
      dynamicFlowId: 'dynamic-flow',
      now: 3000,
      latestConsensusTrace: {
        runId: 'orch-run-1',
        ts: 1800,
        type: 'consensus',
        status: 'running',
        summary: 'request more context',
        detail: {
          agreementScore: 0.51,
          quorumStatus: 'met',
          dissentCount: 1,
          decision: 'request_context',
        },
      },
      traces: [{
        runId: 'orch-run-1',
        ts: 1800,
        type: 'consensus',
        status: 'running',
        summary: 'request more context',
        detail: {
          agreementScore: 0.51,
          quorumStatus: 'met',
          dissentCount: 1,
          decision: 'request_context',
        },
      }],
    });

    expect(observationStep).toMatchObject({
      kind: 'captured',
      observation: {
        runId: 'orch-run-1',
        declarationId: 'flow-1',
        capturedAt: new Date(3000),
        consensus: {
          agreementScore: 0.51,
          quorumStatus: 'met',
          dissentCount: 1,
          decision: 'request_context',
        },
        spans: {
          agentTurns: 2,
          guardrailRejections: 1,
          durationMs: 1500,
        },
        outcome: 'completed',
      },
    });
  });
});
