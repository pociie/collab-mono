import { describe, expect, it } from 'vitest';
import {
  RuntimePreparationDynamicWorkflowTraceStatus,
  RuntimePreparationContextAssemblySummary,
  RuntimePreparationTraceEvidenceTrail,
  RuntimePreparationHandoffReloadRequestPosture,
  RuntimePreparationHandoffReadinessTraceStatus,
  RuntimePreparationHandoffTraceMaterial,
  RuntimePreparationHandoffTraceSequence,
  RuntimePreparationHookDispatchPosture,
  RuntimePreparationLowConfidenceTransition,
  RuntimePreparationTrace,
  RuntimePreparationTraceTimeline,
} from '../domain/trace/index.js';
import type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
  ExecutionConfidenceReport,
} from '../domain/confidence/index.js';
import type {
  HandoffReloadRequest,
  HandoffPackageSnapshot,
} from '../domain/handoff/index.js';
import {
  HandoffPackageReadiness,
} from '../domain/handoff/index.js';
import type {
  ContextPackageSnapshot,
} from '../domain/context-package/index.js';
import type {
  A2AReviewerLifecyclePlanSnapshot,
  A2AReviewerWorkerSynthesisSnapshot,
} from '../domain/runtime-collaboration/index.js';
import {
  DefaultRuntimePreparationTraceProjector,
  type RuntimePreparationTraceSections,
} from '../application/runtime-preparation-trace-projector.js';

function contextPackage(): ContextPackageSnapshot {
  return {
    id: 'ctx-1',
    requestRefId: 'req-1',
    loads: [{
      id: 'load-1',
      kind: 'workspace_file',
      label: 'README.md',
      required: true,
      status: 'loaded',
    }],
    budget: {
      limits: { total: 10000 },
      expectedUsage: { total: 1200 },
    },
    handoff: {
      workflowDeclarationId: 'flow-1',
      status: 'needs_context',
      continuationStateId: 'state-1',
      initialContextRefCount: 1,
      reusableContextRefCount: 1,
      neverPropagateRefCount: 1,
    },
    reloadPlan: {
      requestIds: ['reload-1'],
      includeRefCount: 1,
      excludeRefCount: 1,
      requiresOperatorReview: true,
    },
  };
}

function confidenceReport(input?: Partial<ExecutionConfidenceReport>): ExecutionConfidenceReport {
  const dimension = (id: ConfidenceDimensionId): ConfidenceDimensionScore => ({
    id,
    score: 0.8,
    weight: 1,
    reasons: [],
  });

  return {
    score: 0.42,
    threshold: 0.8,
    decision: 'execute_with_review',
    dimensions: {
      ambiguity: dimension('ambiguity'),
      domainComplexity: dimension('domainComplexity'),
      risk: dimension('risk'),
      contextSufficiency: dimension('contextSufficiency'),
      executionReadiness: dimension('executionReadiness'),
      verifiability: dimension('verifiability'),
    },
    spawnBudget: 2,
    recommendedAgents: ['reviewer'],
    requiredApprovals: [],
    missingContext: ['workspace_directory'],
    risks: ['low confidence'],
    traceSummary: 'Confidence 0.42 / threshold 0.80',
    ...input,
  };
}

function handoffPackage(): HandoffPackageSnapshot {
  return {
    id: 'handoff-1',
    workflowDeclarationId: 'flow-1',
    continuationStateId: 'state-1',
    fromAgentId: 'orchestrator',
    toAgentId: 'reviewer',
    status: 'needs_context',
    task: {
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      instruction: 'Review workspace edit',
      outputKind: 'text',
    },
    initialContextRefs: [{
      id: 'ctx-file',
      kind: 'workspace_file',
      label: 'README.md',
      required: true,
      source: 'user_mention',
    }],
    artifactRefs: [],
    context: {
      initial: [],
      private: [],
      reusable: [{
        id: 'reuse-1',
        kind: 'workspace_file',
        label: 'Reusable file',
        source: 'session_store',
        freshness: 'fresh',
        propagation: 'reusable',
        reason: 'still useful',
      }],
      synthesisOnly: [],
      neverPropagate: [{
        id: 'stale-1',
        kind: 'session_summary',
        label: 'Stale summary',
        source: 'session_store',
        freshness: 'stale',
        propagation: 'never',
        reason: 'outdated',
      }],
    },
    selectedCapabilities: {
      skills: [],
      mcps: [],
      assistantHooks: [],
      runtimePolicyHooks: [],
      tools: [],
    },
    summary: {
      status: 'needs_context',
      files: [],
      decisions: [],
      blockers: ['missing mission doc'],
      next: ['reload context'],
    },
    budget: {
      compactAtRatio: 0.8,
    },
    neverPropagate: ['stale-1'],
    revision: {
      version: 2,
      createdAt: '2026-06-29T00:00:00.000Z',
      updatedAt: '2026-06-29T00:05:00.000Z',
      changes: [{
        at: '2026-06-29T00:05:00.000Z',
        author: 'orchestrator',
        reason: 'stale context filtered',
        changedFields: ['context'],
      }],
    },
    reloadPlan: {
      requestIds: ['reload-1'],
      includeRefIds: ['ctx-file'],
      excludeRefIds: ['stale-1'],
      requiredContextKinds: ['workspace_file'],
      requiresOperatorReview: true,
    },
  };
}

function a2aReviewerLifecycle(): A2AReviewerLifecyclePlanSnapshot {
  return {
    scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
    mode: 'local_phase_execution',
    decision: 'stopped_repeated_fingerprint',
    runtimeBehavior: 'report_only',
    publicSurfaceImpact: 'none',
    roles: [{
      roleId: 'business_flow_reviewer',
      purpose: 'Review repeated loop evidence.',
      evidenceRefs: ['tmp/harness/next-action-current.json'],
      expectedResponseContract: 'structured finding report only',
      timeoutBehavior: 'return unresolved finding before budget is exceeded',
    }, {
      roleId: 'module_owner_reviewer',
      purpose: 'Review module ownership.',
      evidenceRefs: ['docs/plan/harness/harness-loop-phase-module-current-state.md'],
      expectedResponseContract: 'structured finding report only',
      timeoutBehavior: 'return unresolved finding before budget is exceeded',
    }, {
      roleId: 'runtime_policy_reviewer',
      purpose: 'Review runtime boundary.',
      evidenceRefs: ['docs/plan/harness/a2a-plan-loop-composition-lifecycle-hardening-proposal.md'],
      expectedResponseContract: 'structured finding report only',
      timeoutBehavior: 'return unresolved finding before budget is exceeded',
    }],
    roleCount: 3,
    evidenceRefs: ['tmp/harness/next-action-current.json'],
    controls: {
      workerCap: 3,
      maximumReviewRounds: 2,
      unchangedFingerprintLimit: 3,
      maximumRevisionCount: 2,
      aggregationRule: 'fan_out_fan_in with one synthesis owner',
      synthesisOwner: 'aggregation_reviewer',
      disagreementPolicy: 'escalate to targeted question',
      rollbackMode: 'local_phase_execution',
      allowedGrantKinds: [],
      tokenBudget: 'bounded reviewer summary only',
      timeBudget: 'single planning turn',
    },
    fingerprint: {
      currentFingerprint: '1caf870779853769',
      unchangedCount: 3,
    },
    stopReasons: ['unchanged_decision_fingerprint_limit_reached'],
    rejectedReasons: ['unchanged_decision_fingerprint_limit_reached'],
    boundaryGrantKinds: [],
    problem: 'local_phase_execution repeated unchanged plan-loop decisions',
    rootCause: 'composed harness packets returned to broad discovery instead of a bounded target or scenario',
    source: 'lifecycle_hardening_policy',
  };
}

function a2aReviewerWorkerSynthesis(): A2AReviewerWorkerSynthesisSnapshot {
  return {
    scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
    decision: 'stopped_disagreement',
    runtimeBehavior: 'report_only_synthesis',
    publicSurfaceImpact: 'none',
    driverDecision: 'executed_bounded_local',
    controls: {
      synthesisRoot: 'A2AReviewerWorkerSynthesisPolicy',
      synthesisOwner: 'aggregation_reviewer',
      aggregationRule: 'supervisor fan-in with one synthesis owner',
      workerBudget: 3,
      unchangedFingerprintLimit: 3,
      disagreementPolicy: 'escalate_to_targeted_question',
      rollbackMode: 'local_phase_execution',
      rawDetailExposure: 'disabled',
      publicSurfaceImpact: 'none',
      modelInvocation: 'disabled',
      toolInvocation: 'disabled',
      mcpInvocation: 'disabled',
      hookInvocation: 'disabled',
      allowedGrantKinds: [],
    },
    completedWorkerCount: 3,
    acceptedFindingCount: 2,
    disagreementCount: 1,
    unresolvedFindingCount: 0,
    synthesisState: 'targeted_question_required',
    targetedQuestion: 'aggregation_reviewer must ask one targeted question before continuing reviewer synthesis.',
    rollbackMode: 'local_phase_execution',
    rawReviewerDetail: 'not_exposed',
    boundaryGrantKinds: [],
    stopReasons: ['reviewer_disagreement:runtime_policy_reviewer'],
    source: 'worker_synthesis_policy',
  };
}

describe('RuntimePreparationTrace', () => {
  it('lets the runtime preparation trace projector use injected trace sections', () => {
    const calls: string[] = [];
    const sections: RuntimePreparationTraceSections = {
      contextAssembly: {
        record(input) {
          const source = input.assemblyPlan as { readonly requestRefId?: string };
          calls.push(`context:${source.requestRefId ?? 'unknown'}`);
        },
      },
      handoff: {
        record(input) {
          calls.push(`handoff:${input.runId}:${input.requestRefId}`);
        },
      },
      deferredReload: {
        record(input) {
          calls.push(`reload:${input.reloadPlan ? 'present' : 'absent'}`);
        },
      },
      guardrail: {
        record(input) {
          calls.push(`guardrail:${input.guardrails.length}`);
        },
      },
      hookDispatch: {
        record(input) {
          calls.push(`hook:${input.summaries.length}`);
        },
      },
      inspection: {
        record(input) {
          calls.push(`inspection:${input.inspection.status}`);
        },
      },
      confidence: {
        record(input) {
          calls.push(`confidence:${input.confidence.score}`);
        },
      },
      dynamicWorkflow: {
        record(input) {
          calls.push(`dynamic:${input.capabilityCards.length}`);
        },
      },
      phaseRequirement: {
        record(input) {
          calls.push(`phase:${input.phaseRequirements.length}`);
        },
      },
      requestExecutionExpressionShadow: {
        record(input) {
          calls.push(`expression:${input.shadow?.status ?? 'absent'}`);
        },
      },
      a2aReviewerLifecycle: {
        record(input) {
          calls.push(`a2a:${input.lifecycle?.decision ?? 'absent'}`);
        },
      },
      a2aReviewerWorkerSynthesis: {
        record(input) {
          calls.push(`a2a-synthesis:${input.synthesis?.decision ?? 'absent'}`);
        },
      },
    };
    const projector = new DefaultRuntimePreparationTraceProjector({
      evaluateHandoffEvidenceGate: {
        conduct() {
          throw new Error('Injected handoff section should own handoff evidence evaluation.');
        },
      },
    }, sections);

    const items = projector.project({
      assemblyPlan: {
        requestRefId: 'request-section',
        contextPackage: contextPackage(),
        skillLoads: [],
        mcpLoads: [],
        assistantHookLoads: [],
        runtimePolicyHookLoads: [],
      },
      manifest: {
        runId: 'run-section',
      },
      guardrails: [{ event: 'before_subagent_start', hookName: 'hook', decision: 'allow' }],
      hookDispatchSummaries: [{
        event: 'before_subagent_start',
        hookCount: 1,
        blocked: 0,
        warnings: 0,
        modified: 0,
        durationMs: 1,
      }],
      inspection: {
        status: 'sufficient',
        traceSummary: 'Context sufficient.',
      },
      confidence: confidenceReport({ score: 0.95, threshold: 0.8 }),
      capabilityCards: [],
      phaseRequirements: [{
        phaseId: 'phase-section',
        decision: 'review_required',
        agentRoleCount: 1,
        skillBindingCount: 0,
        toolGrantCount: 0,
        hookBindingCount: 0,
        artifactBindingCount: 1,
        configurationDecisionCount: 0,
        interruptionCount: 0,
        validationRefCount: 0,
        observationCategoryCount: 0,
        findingCount: 1,
        source: 'report_only',
      }],
      a2aReviewerLifecycle: a2aReviewerLifecycle(),
      a2aReviewerWorkerSynthesis: a2aReviewerWorkerSynthesis(),
    } as never);

    expect(calls).toEqual([
      'context:request-section',
      'handoff:run-section:request-section',
      'reload:absent',
      'guardrail:1',
      'hook:1',
      'inspection:sufficient',
      'confidence:0.95',
      'dynamic:0',
      'phase:1',
      'expression:absent',
      'a2a:stopped_repeated_fingerprint',
      'a2a-synthesis:stopped_disagreement',
    ]);
    expect(items).toEqual([]);
  });

  it('projects report-only A2A reviewer lifecycle decisions into runtime preparation trace items', () => {
    expect(RuntimePreparationTrace.a2aReviewerLifecycle({
      lifecycle: a2aReviewerLifecycle(),
    })).toEqual(expect.objectContaining({
      kind: 'a2a_reviewer_lifecycle',
      status: 'running',
      summary: 'scenario=p4_plan_loop_composition_local_phase_insufficiency · decision=stopped_repeated_fingerprint · mode=local_phase_execution · roles=3 · rollback=local_phase_execution · boundary=0 · stops=1',
      detail: expect.objectContaining({
        scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
        runtimeBehavior: 'report_only',
        publicSurfaceImpact: 'none',
      }),
    }));
  });

  it('projects report-only A2A reviewer worker synthesis decisions into runtime preparation trace items', () => {
    expect(RuntimePreparationTrace.a2aReviewerWorkerSynthesis({
      synthesis: a2aReviewerWorkerSynthesis(),
    })).toEqual(expect.objectContaining({
      kind: 'a2a_reviewer_worker_synthesis',
      status: 'running',
      summary: 'scenario=p4_plan_loop_composition_local_phase_insufficiency · decision=stopped_disagreement · state=targeted_question_required · workers=3 · disagreements=1 · rollback=local_phase_execution · boundary=0 · stops=1',
      detail: expect.objectContaining({
        scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
        runtimeBehavior: 'report_only_synthesis',
        publicSurfaceImpact: 'none',
        rawReviewerDetail: 'not_exposed',
      }),
    }));
  });

  it('records optional A2A reviewer lifecycle trace only when present', () => {
    const timeline = RuntimePreparationTraceTimeline.start();
    const sections: RuntimePreparationTraceSections['a2aReviewerLifecycle'] = {
      record(input) {
        if (!input.lifecycle) return;
        input.timeline.record(RuntimePreparationTrace.a2aReviewerLifecycle({
          lifecycle: input.lifecycle,
        }));
      },
    };

    sections.record({ timeline });
    expect(timeline.items()).toEqual([]);

    sections.record({ timeline, lifecycle: a2aReviewerLifecycle() });
    expect(timeline.items()).toHaveLength(1);
    expect(timeline.items()[0]).toMatchObject({
      kind: 'a2a_reviewer_lifecycle',
      status: 'running',
    });
  });

  it('records optional A2A reviewer worker synthesis trace only when present', () => {
    const timeline = RuntimePreparationTraceTimeline.start();
    const sections: RuntimePreparationTraceSections['a2aReviewerWorkerSynthesis'] = {
      record(input) {
        if (!input.synthesis) return;
        input.timeline.record(RuntimePreparationTrace.a2aReviewerWorkerSynthesis({
          synthesis: input.synthesis,
        }));
      },
    };

    sections.record({ timeline });
    expect(timeline.items()).toEqual([]);

    sections.record({ timeline, synthesis: a2aReviewerWorkerSynthesis() });
    expect(timeline.items()).toHaveLength(1);
    expect(timeline.items()[0]).toMatchObject({
      kind: 'a2a_reviewer_worker_synthesis',
      status: 'running',
    });
  });

  it('projects report-only phase requirements into runtime preparation trace items', () => {
    expect(RuntimePreparationTrace.phaseRequirement({
      requirement: {
        phaseId: 'phase-review',
        phaseName: 'Review',
        decision: 'review_required',
        agentRoleCount: 2,
        skillBindingCount: 1,
        toolGrantCount: 1,
        hookBindingCount: 0,
        artifactBindingCount: 1,
        configurationDecisionCount: 0,
        interruptionCount: 0,
        validationRefCount: 1,
        observationCategoryCount: 1,
        findingCount: 2,
        source: 'report_only',
      },
    })).toEqual(expect.objectContaining({
      kind: 'phase_requirement',
      status: 'running',
      summary: 'phase=phase-review · decision=review_required · roles=2 · artifacts=1 · interruptions=0 · findings=2',
      detail: expect.objectContaining({
        phaseId: 'phase-review',
        source: 'report_only',
      }),
    }));
  });

  it('projects request expression closure without turning it into execution evidence', () => {
    expect(RuntimePreparationTrace.requestExecutionExpressionShadow({
      shadow: {
        kind: 'runtime-request-execution-expression-shadow/v1',
        status: 'ready',
        reportOnly: true,
        authorityEffect: 'none',
        acceptedAsExecutionEvidence: false,
        consumerRef: '@collab/feature-agent-runtime/composition#runtimeExecutionPreparationUseCases',
        projectionId: 'projection:test',
        expressionDigest: `sha256:${'1'.repeat(64)}`,
        requestRevision: 'request:test:r1',
        requestDigest: `sha256:${'2'.repeat(64)}`,
        compositionRef: 'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
        compositionDigest: `sha256:${'3'.repeat(64)}`,
        mode: 'loop',
        topologyRequirement: 'none',
        expressionDisposition: 'complete_expression',
        missingFactCount: 0,
        conflictCount: 0,
        findingCodes: [],
        rollbackDisposition: 'disable_request_execution_expression_shadow',
      },
    })).toMatchObject({
      kind: 'request_execution_expression_shadow',
      status: 'success',
      summary: 'status=ready · mode=loop · topology=none · findings=0',
      detail: {
        reportOnly: true,
        authorityEffect: 'none',
        acceptedAsExecutionEvidence: false,
      },
    });
  });

  it('summarizes context assembly material through a trace value object', () => {
    const summary = RuntimePreparationContextAssemblySummary.fromAssemblyPlan({
      contextPackage: contextPackage(),
      skillLoads: [1],
      mcpLoads: [1, 2],
      assistantHookLoads: [],
      runtimePolicyHookLoads: [1],
    });

    expect(summary.status()).toBe('running');
    expect(summary.text()).toBe(
      'context 1개 · skill 1개 · MCP 2개 · assistant hook 0개 · runtime policy hook 1개 · handoff needs_context · reload 1개',
    );
  });

  it('projects context assembly from the context package aggregate snapshot', () => {
    expect(RuntimePreparationTrace.contextAssembly({
      assemblyPlan: {
        contextPackage: contextPackage(),
        skillLoads: [1],
        mcpLoads: [1, 2],
        assistantHookLoads: [],
        runtimePolicyHookLoads: [1],
      },
    })).toMatchObject({
      kind: 'context_assembly',
      status: 'running',
      summary: 'context 1개 · skill 1개 · MCP 2개 · assistant hook 0개 · runtime policy hook 1개 · handoff needs_context · reload 1개',
    });
  });

  it('keeps trace detail isolated from source preparation material', () => {
    const assemblyPlan = {
      contextPackage: contextPackage(),
      skillLoads: [{ name: 'skill-a', nested: { refs: ['ref-a'] } }],
      mcpLoads: [],
      assistantHookLoads: [],
      runtimePolicyHookLoads: [],
    };

    const item = RuntimePreparationTrace.contextAssembly({ assemblyPlan });
    assemblyPlan.skillLoads[0].nested.refs.push('source-mutated');

    const detail = item.detail as typeof assemblyPlan;
    detail.skillLoads[0].nested.refs.push('detail-mutated');

    expect(assemblyPlan.skillLoads[0].nested.refs).toEqual(['ref-a', 'source-mutated']);
    expect((item.detail as typeof assemblyPlan).skillLoads[0].nested.refs).toEqual(['ref-a', 'detail-mutated']);
  });

  it('projects trace evidence trail material without exposing trace item details', () => {
    const item = RuntimePreparationTrace.contextAssembly({
      assemblyPlan: {
        contextPackage: contextPackage(),
        skillLoads: [{ name: 'skill-a', nested: { refs: ['ref-a'] } }],
        mcpLoads: [],
        assistantHookLoads: [],
        runtimePolicyHookLoads: [],
      },
    });
    const trail = RuntimePreparationTraceEvidenceTrail.from([item]);
    const firstRead = trail.traces();
    ((firstRead[0]?.detail as {
      skillLoads: Array<{ nested: { refs: string[] } }>;
    }).skillLoads[0]?.nested.refs as string[]).push('mutated-trail');

    expect(trail.snapshot()).toMatchObject({
      traces: [{
        type: 'context_assembly',
        status: 'running',
        summary: 'context 1개 · skill 1개 · MCP 0개 · assistant hook 0개 · runtime policy hook 0개 · handoff needs_context · reload 1개',
      }],
    });
    expect(((trail.traces()[0]?.detail as {
      skillLoads: Array<{ nested: { refs: string[] } }>;
    }).skillLoads[0]?.nested.refs)).toEqual(['ref-a']);
  });

  it('records preparation trace timeline material without exposing item details', () => {
    const item = RuntimePreparationTrace.contextAssembly({
      assemblyPlan: {
        contextPackage: contextPackage(),
        skillLoads: [{ name: 'skill-a', nested: { refs: ['ref-a'] } }],
        mcpLoads: [],
        assistantHookLoads: [],
        runtimePolicyHookLoads: [],
      },
    });
    const timeline = RuntimePreparationTraceTimeline.start();

    timeline.record(item);
    timeline.recordOptional(undefined);
    timeline.recordMany([RuntimePreparationTrace.guardrail({
      guardrail: {
        event: 'before_tool_use',
        hookName: 'readOnlyGuard',
        decision: 'allow',
      },
    })]);

    ((item.detail as {
      skillLoads: Array<{ nested: { refs: string[] } }>;
    }).skillLoads[0]?.nested.refs as string[]).push('source-mutated');
    const firstRead = timeline.items();
    ((firstRead[0]?.detail as {
      skillLoads: Array<{ nested: { refs: string[] } }>;
    }).skillLoads[0]?.nested.refs as string[]).push('read-mutated');

    expect(timeline.items().map(trace => trace.kind)).toEqual([
      'context_assembly',
      'guardrail',
    ]);
    expect((timeline.items()[0]?.detail as {
      skillLoads: Array<{ nested: { refs: string[] } }>;
    }).skillLoads[0]?.nested.refs).toEqual(['ref-a']);
    expect(timeline.evidenceTrail().traces().map(trace => trace.type)).toEqual([
      'context_assembly',
      'guardrail',
    ]);
  });

  it('keeps handoff trace detail isolated from source handoff material', () => {
    const source = handoffPackage();
    const items = RuntimePreparationTrace.handoffPackage({ handoffPackage: source });
    (source.revision?.changes[0]?.changedFields as string[] | undefined)?.push('source-mutated');
    (source.reloadPlan?.requestIds as string[] | undefined)?.push('source-mutated');

    const continuationDetail = items.find(item => item.kind === 'continuation_loaded')?.detail as {
      revision?: NonNullable<HandoffPackageSnapshot['revision']>;
    };
    const reloadDetail = items.find(item => item.kind === 'handoff_reload_loaded')?.detail as {
      requestIds: string[];
    };
    (continuationDetail.revision?.changes[0]?.changedFields as string[] | undefined)?.push('detail-mutated');
    reloadDetail.requestIds.push('detail-mutated');

    const nextItems = RuntimePreparationTrace.handoffPackage({ handoffPackage: handoffPackage() });
    const nextContinuationDetail = nextItems.find(item => item.kind === 'continuation_loaded')?.detail as {
      revision?: NonNullable<HandoffPackageSnapshot['revision']>;
    };
    const nextReloadDetail = nextItems.find(item => item.kind === 'handoff_reload_loaded')?.detail as {
      requestIds: string[];
    };

    expect(source.revision?.changes[0]?.changedFields).toEqual(['context', 'source-mutated']);
    expect(continuationDetail.revision?.changes[0]?.changedFields).toEqual(['context', 'detail-mutated']);
    expect(nextContinuationDetail.revision?.changes[0]?.changedFields).toEqual(['context']);
    expect(source.reloadPlan?.requestIds).toEqual(['reload-1', 'source-mutated']);
    expect(reloadDetail.requestIds).toEqual(['reload-1', 'detail-mutated']);
    expect(nextReloadDetail.requestIds).toEqual(['reload-1']);
  });

  it('projects handoff continuation, filtering, reload, and handoff summary traces', () => {
    expect(RuntimePreparationTrace.handoffPackage({
      handoffPackage: handoffPackage(),
    }).map(item => [item.kind, item.status, item.summary])).toEqual([
      ['continuation_loaded', 'running', 'state=state-1 · reusable=1 · stale=1'],
      ['handoff_package_created', 'running', 'package=handoff-1 · to=reviewer · status=needs_context'],
      ['handoff_context_filtered', 'running', 'package=handoff-1 · removed=1'],
      ['handoff_revision_recorded', 'success', 'state=state-1 · version=2'],
      ['handoff_reload_loaded', 'running', '1 reload requests · include=1 · exclude=1 · operator review required'],
    ]);

    expect(RuntimePreparationTrace.handoff({
      handoffPackage: handoffPackage(),
    })).toMatchObject({
      kind: 'handoff',
      status: 'running',
      summary: 'orchestrator -> reviewer · status=needs_context · 1 initial refs',
    });
  });

  it('projects handoff trace status through handoff readiness without changing existing semantics', () => {
    const approvalPackage: HandoffPackageSnapshot = {
      ...handoffPackage(),
      status: 'needs_approval',
      summary: {
        ...handoffPackage().summary,
        status: 'needs_approval',
      },
    };

    expect(RuntimePreparationTrace.handoffPackage({
      handoffPackage: approvalPackage,
    }).map(item => [item.kind, item.status])).toEqual([
      ['continuation_loaded', 'success'],
      ['handoff_package_created', 'failed'],
      ['handoff_context_filtered', 'running'],
      ['handoff_revision_recorded', 'success'],
      ['handoff_reload_loaded', 'running'],
    ]);

    expect(RuntimePreparationTrace.handoff({
      handoffPackage: approvalPackage,
    })).toMatchObject({
      kind: 'handoff',
      status: 'failed',
    });
  });

  it('expresses handoff trace ordering as a reusable sequence', () => {
    const sequence = RuntimePreparationHandoffTraceSequence.from({
      handoffPackage: handoffPackage(),
    });

    expect(sequence.openingItems().map(item => item.kind)).toEqual([
      'continuation_loaded',
      'handoff_package_created',
      'handoff_context_filtered',
      'handoff_revision_recorded',
      'handoff_reload_loaded',
    ]);
    expect(sequence.completionItems({
      reloadRequests: [{
        id: 'reload-request-1',
        runId: 'run-1',
        severity: 'warning',
        reason: 'missing_evidence',
        summary: 'mission doc missing',
        missingEvidence: ['mission_doc'],
        reloadPlan: {
          requiredContextKinds: ['session_summary'],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-06-29T00:00:00.000Z',
      }],
    }).map(item => item.kind)).toEqual([
      'handoff_reload_requested',
      'handoff',
    ]);
    expect(sequence.items({
      reloadRequests: [{
        id: 'reload-request-1',
        runId: 'run-1',
        severity: 'warning',
        reason: 'missing_evidence',
        summary: 'mission doc missing',
        missingEvidence: ['mission_doc'],
        reloadPlan: {
          requiredContextKinds: ['session_summary'],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-06-29T00:00:00.000Z',
      }],
    }).map(item => item.kind)).toEqual([
      'continuation_loaded',
      'handoff_package_created',
      'handoff_context_filtered',
      'handoff_revision_recorded',
      'handoff_reload_loaded',
      'handoff_reload_requested',
      'handoff',
    ]);
  });

  it('selects absent and present handoff trace material without application guards', () => {
    const absent = RuntimePreparationHandoffTraceMaterial
      .fromOptionalPackage({})
      .select({
        absent: () => 'absent',
        present: () => 'present',
      });
    const sourcePackage = handoffPackage();
    type HandoffTraceMaterialPath =
      | { readonly path: 'absent' }
      | {
        readonly path: 'present';
        readonly packageId: string;
        readonly openingKinds: readonly string[];
        readonly firstContextRefId?: string;
      };

    const present = RuntimePreparationHandoffTraceMaterial
      .fromOptionalPackage({ handoffPackage: sourcePackage })
      .select<HandoffTraceMaterialPath>({
        absent: () => ({ path: 'absent' as const }),
        present: (material) => {
          const snapshot = material.packageSnapshot();
          (snapshot as unknown as {
            initialContextRefs: Array<{ id: string }>;
          }).initialContextRefs[0]!.id = 'mutated';
          return {
            path: 'present' as const,
            packageId: material.packageSnapshot().id,
            openingKinds: material.traceSequence().openingItems().map(item => item.kind),
            firstContextRefId: material.packageSnapshot().initialContextRefs[0]?.id,
          };
        },
      });

    expect(absent).toBe('absent');
    expect(present).toEqual({
      path: 'present',
      packageId: 'handoff-1',
      openingKinds: [
        'continuation_loaded',
        'handoff_package_created',
        'handoff_context_filtered',
        'handoff_revision_recorded',
        'handoff_reload_loaded',
      ],
      firstContextRefId: 'ctx-file',
    });
  });

  it('projects deferred and requested reload traces', () => {
    expect(RuntimePreparationTrace.handoffReloadDeferred({
      reloadPlan: handoffPackage().reloadPlan!,
    })).toMatchObject({
      kind: 'handoff_reload_deferred',
      status: 'running',
      summary: '1 reload requests deferred · handoff package not materialized',
      detail: {
        requestIds: ['reload-1'],
        includeRefs: 1,
        excludeRefs: 1,
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: true,
      },
    });
    expect(RuntimePreparationTrace.handoffReloadRequested({
      request: {
        id: 'reload-request-1',
        runId: 'run-1',
        severity: 'blocking',
        reason: 'missing_evidence',
        summary: 'mission doc missing',
        missingEvidence: ['mission_doc'],
        reloadPlan: {
          requiredContextKinds: ['session_summary'],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-06-29T00:00:00.000Z',
      },
    })).toMatchObject({
      kind: 'handoff_reload_requested',
      status: 'failed',
      summary: 'blocking:missing_evidence · mission doc missing',
    });
  });

  it('decides whether deferred reload trace is needed from handoff material', () => {
    const reloadPlan = handoffPackage().reloadPlan!;
    const emptyReloadPlan = {
      ...reloadPlan,
      requestIds: [],
      includeRefIds: [],
      excludeRefIds: [],
      requiredContextKinds: [],
      requiresOperatorReview: false,
    };

    expect(RuntimePreparationTrace.deferredHandoffReload({
      reloadPlan,
    })).toMatchObject({
      kind: 'handoff_reload_deferred',
      status: 'running',
    });
    expect(RuntimePreparationTrace.deferredHandoffReload({
      handoffPackage: handoffPackage(),
      reloadPlan,
    })).toBeUndefined();
    expect(RuntimePreparationTrace.deferredHandoffReload({
      reloadPlan: emptyReloadPlan,
    })).toBeUndefined();
    expect(RuntimePreparationTrace.deferredHandoffReload({})).toBeUndefined();
  });

  it('projects guardrail trace status from gate decision posture', () => {
    expect(RuntimePreparationTrace.guardrail({
      guardrail: {
        event: 'before_tool_use',
        hookName: 'privateNetworkGuard',
        decision: 'block',
      },
    })).toMatchObject({
      kind: 'guardrail',
      status: 'failed',
    });
    expect(RuntimePreparationTrace.guardrail({
      guardrail: {
        event: 'before_tool_use',
        hookName: 'largePatchGuard',
        decision: 'warn',
      },
    })).toMatchObject({
      kind: 'guardrail',
      status: 'running',
    });
    expect(RuntimePreparationTrace.guardrail({
      guardrail: {
        event: 'before_tool_use',
        hookName: 'readOnlyGuard',
        decision: 'allow',
      },
    })).toMatchObject({
      kind: 'guardrail',
      status: 'success',
    });
  });

  it('projects hook dispatch trace status from hook dispatch posture', () => {
    const blocked = RuntimePreparationHookDispatchPosture.from({
      blocked: 1,
      warnings: 2,
    });
    const warning = RuntimePreparationHookDispatchPosture.from({
      blocked: 0,
      warnings: 1,
    });
    const success = RuntimePreparationHookDispatchPosture.from({
      blocked: 0,
      warnings: 0,
    });

    expect(blocked.blocked()).toBe(true);
    expect(blocked.snapshot()).toEqual({
      status: 'failed',
      blocked: 1,
      warnings: 2,
    });
    expect(warning.warns()).toBe(true);
    expect(warning.status()).toBe('running');
    expect(success.status()).toBe('success');
    expect(RuntimePreparationTrace.hookDispatch({
      summary: {
        event: 'before_tool_use',
        hookCount: 2,
        blocked: 0,
        warnings: 1,
        modified: 0,
        durationMs: 10,
      },
    })).toMatchObject({
      kind: 'guardrail',
      status: 'running',
      summary: 'before_tool_use dispatch · hooks=2 · block=0 · warn=1 · modify=0 · durationMs=10',
    });
  });

  it('projects handoff readiness trace status as reusable observation material', () => {
    const ready = RuntimePreparationHandoffReadinessTraceStatus.from(
      HandoffPackageReadiness.from({ status: 'ready' }),
    );
    const needsContext = RuntimePreparationHandoffReadinessTraceStatus.from(
      HandoffPackageReadiness.from({ status: 'needs_context' }),
    );
    const blocked = RuntimePreparationHandoffReadinessTraceStatus.from(
      HandoffPackageReadiness.from({ status: 'blocked' }),
    );

    expect(ready.snapshot()).toEqual({
      packageStatus: 'success',
      continuationStatus: 'success',
    });
    expect(needsContext.snapshot()).toEqual({
      packageStatus: 'running',
      continuationStatus: 'running',
    });
    expect(blocked.packageStatus()).toBe('failed');
    expect(blocked.continuationStatus()).toBe('failed');
  });

  it('projects context inspection trace status from context readiness posture', () => {
    expect(RuntimePreparationTrace.contextInspection({
      inspection: {
        status: 'insufficient',
        traceSummary: 'Context insufficient.',
      },
    })).toMatchObject({
      kind: 'context_inspection',
      status: 'failed',
    });
    expect(RuntimePreparationTrace.contextInspection({
      inspection: {
        status: 'warning',
        traceSummary: 'Context warning.',
      },
    })).toMatchObject({
      kind: 'context_inspection',
      status: 'running',
    });
    expect(RuntimePreparationTrace.contextInspection({
      inspection: {
        status: 'custom',
        traceSummary: 'Context custom.',
      },
    })).toMatchObject({
      kind: 'context_inspection',
      status: 'success',
    });
  });

  it('describes low-confidence transition posture as a reusable value object', () => {
    const reviewTransition = RuntimePreparationLowConfidenceTransition.from({
      confidence: confidenceReport(),
      lowConfidenceAction: 'add_review_agent',
    });
    const stopTransition = RuntimePreparationLowConfidenceTransition.from({
      confidence: confidenceReport({ decision: 'stop' }),
      lowConfidenceAction: 'stop',
    });
    const sufficient = RuntimePreparationLowConfidenceTransition.from({
      confidence: confidenceReport({ score: 0.9, threshold: 0.8 }),
      lowConfidenceAction: 'add_review_agent',
    });

    expect(reviewTransition.required()).toBe(true);
    expect(reviewTransition.status()).toBe('running');
    expect(reviewTransition.blocksRuntime()).toBe(false);
    expect(reviewTransition.snapshot()).toEqual({
      transitionRequired: true,
      status: 'running',
      score: 0.42,
      threshold: 0.8,
      action: 'add_review_agent',
    });
    expect(stopTransition.required()).toBe(true);
    expect(stopTransition.status()).toBe('failed');
    expect(stopTransition.blocksRuntime()).toBe(true);
    expect(sufficient.required()).toBe(false);
    expect(sufficient.status()).toBeUndefined();
  });

  it('projects low-confidence transition trace through low-confidence posture', () => {
    expect(RuntimePreparationTrace.lowConfidenceTransition({
      confidence: confidenceReport(),
      lowConfidenceAction: 'add_review_agent',
    })).toMatchObject({
      kind: 'handoff',
      status: 'running',
      summary: expect.stringContaining('Review Agent 추가'),
    });
    expect(RuntimePreparationTrace.lowConfidenceTransition({
      confidence: confidenceReport({ decision: 'stop' }),
      lowConfidenceAction: 'stop',
    })).toMatchObject({
      kind: 'handoff',
      status: 'failed',
      summary: expect.stringContaining('중단'),
    });
    expect(RuntimePreparationTrace.lowConfidenceTransition({
      confidence: confidenceReport({ score: 0.95, threshold: 0.8 }),
      lowConfidenceAction: 'add_review_agent',
    })).toBeUndefined();
  });

  it('describes dynamic workflow trace status as a reusable value object', () => {
    const running = RuntimePreparationDynamicWorkflowTraceStatus.from({
      plan: {
        status: 'planned',
        decision: 'spawn_agents',
        nodes: [{ nodeId: 'primary' }, { nodeId: 'reviewer' }],
        rejectedOptions: [],
      },
      workflow: {
        status: 'materialized',
        nodes: [{ nodeId: 'primary' }],
        validation: { status: 'valid' },
      },
    });
    const failed = RuntimePreparationDynamicWorkflowTraceStatus.from({
      plan: {
        status: 'blocked',
        decision: 'request_context',
        nodes: [],
        rejectedOptions: [],
      },
      workflow: {
        status: 'blocked',
        nodes: [],
        validation: { status: 'blocked' },
      },
    });
    const singleAgent = RuntimePreparationDynamicWorkflowTraceStatus.from({
      plan: {
        status: 'planned',
        decision: 'single_agent',
        nodes: [{ nodeId: 'primary' }],
        rejectedOptions: [],
      },
      workflow: {
        status: 'materialized',
        nodes: [{ nodeId: 'primary' }],
        validation: { status: 'valid' },
      },
    });

    expect(running.running()).toBe(true);
    expect(running.snapshot()).toEqual({
      status: 'running',
      planStatus: 'planned',
      workflowStatus: 'materialized',
      decision: 'spawn_agents',
    });
    expect(failed.failed()).toBe(true);
    expect(singleAgent.succeeded()).toBe(true);
    expect(RuntimePreparationDynamicWorkflowTraceStatus.from({}).status()).toBe('success');
  });

  it('projects dynamic workflow plan trace through dynamic workflow trace status', () => {
    expect(RuntimePreparationTrace.dynamicWorkflowPlan({
      plan: {
        status: 'planned',
        decision: 'spawn_agents',
        nodes: [{ nodeId: 'primary' }, { nodeId: 'reviewer' }],
        rejectedOptions: [{ role: 'security', reason: 'spawn budget' }],
      },
      workflow: {
        status: 'materialized',
        nodes: [{ nodeId: 'primary' }],
        validation: { status: 'valid' },
      },
      capabilityCards: [{ id: 'reviewer' }],
    })).toMatchObject({
      kind: 'dynamic_workflow_plan',
      status: 'running',
      summary: 'spawn_agents · nodes 2 · materialized 1 · validation valid · rejected 1',
    });
  });

  it('emits dynamic workflow preparation trace only after plan and workflow are available', () => {
    const plan = {
      status: 'planned',
      decision: 'spawn_agents',
      nodes: [{ nodeId: 'primary' }, { nodeId: 'reviewer' }],
      rejectedOptions: [],
    } as const;
    const workflow = {
      status: 'materialized',
      nodes: [{ nodeId: 'primary' }],
      validation: { status: 'valid' },
    } as const;

    expect(RuntimePreparationTrace.dynamicWorkflowPreparation({
      plan,
      capabilityCards: [],
    })).toBeUndefined();
    expect(RuntimePreparationTrace.dynamicWorkflowPreparation({
      workflow,
      capabilityCards: [],
    })).toBeUndefined();
    expect(RuntimePreparationTrace.dynamicWorkflowPreparation({
      plan,
      workflow,
      capabilityCards: [{ id: 'reviewer' }],
    })).toMatchObject({
      kind: 'dynamic_workflow_plan',
      status: 'running',
      summary: 'spawn_agents · nodes 2 · materialized 1 · validation valid · rejected 0',
    });
  });

  it('keeps requested reload trace detail isolated from source request material', () => {
    const request: MutableHandoffReloadRequest = {
      id: 'reload-request-1',
      runId: 'run-1',
      severity: 'blocking' as const,
      reason: 'missing_evidence' as const,
      summary: 'mission doc missing',
      missingEvidence: ['mission_doc'],
      reloadPlan: {
        requiredContextKinds: ['session_summary'],
        includeRefs: [],
        excludeRefs: [],
        preferLatestHandoff: true,
        requireOperatorReview: true,
      },
      suggestedHandoffUpdate: {
        fields: ['summary'],
        reason: 'Load mission doc.',
      },
      status: 'open' as const,
      createdAt: '2026-06-29T00:00:00.000Z',
    };

    const item = RuntimePreparationTrace.handoffReloadRequested({ request: request as HandoffReloadRequest });
    request.missingEvidence.push('source-mutated');
    request.reloadPlan.requiredContextKinds.push('source-mutated');
    request.suggestedHandoffUpdate.fields.push('source-mutated');

    const detail = item.detail as {
      missingEvidence: string[];
      reloadPlan: { requiredContextKinds: string[] };
      suggestedHandoffUpdate: { fields: string[] };
    };
    detail.missingEvidence.push('detail-mutated');
    detail.reloadPlan.requiredContextKinds.push('detail-mutated');
    detail.suggestedHandoffUpdate.fields.push('detail-mutated');

    expect(request.missingEvidence).toEqual(['mission_doc', 'source-mutated']);
    expect(request.reloadPlan.requiredContextKinds).toEqual(['session_summary', 'source-mutated']);
    expect(request.suggestedHandoffUpdate.fields).toEqual(['summary', 'source-mutated']);
    expect(detail.missingEvidence).toEqual(['mission_doc', 'detail-mutated']);
    expect(detail.reloadPlan.requiredContextKinds).toEqual(['session_summary', 'detail-mutated']);
    expect(detail.suggestedHandoffUpdate.fields).toEqual(['summary', 'detail-mutated']);
  });

  it('projects handoff reload request trace status from reload request posture', () => {
    const blocking = RuntimePreparationHandoffReloadRequestPosture.from({
      severity: 'blocking',
    });
    const warning = RuntimePreparationHandoffReloadRequestPosture.from({
      severity: 'warning',
    });
    const info = RuntimePreparationHandoffReloadRequestPosture.from({
      severity: 'info',
    });

    expect(blocking.blocksPreparation()).toBe(true);
    expect(blocking.snapshot()).toEqual({
      status: 'failed',
      severity: 'blocking',
    });
    expect(warning.warnsPreparation()).toBe(true);
    expect(warning.status()).toBe('running');
    expect(info.status()).toBe('success');
  });
});

type MutableHandoffReloadRequest = Omit<HandoffReloadRequest, 'missingEvidence' | 'reloadPlan' | 'suggestedHandoffUpdate'> & {
  missingEvidence: string[];
  reloadPlan: {
    requiredContextKinds: string[];
    includeRefs: string[];
    excludeRefs: string[];
    preferLatestHandoff: boolean;
    requireOperatorReview: boolean;
  };
  suggestedHandoffUpdate: {
    fields: string[];
    reason: string;
  };
};
