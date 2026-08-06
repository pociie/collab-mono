import { describe, expect, it } from 'vitest';
import {
  createInitialHandoffRevision,
  HandoffContextLoadSet,
  HandoffContinuationReview,
  HandoffPackage,
  HandoffPackageContextStrategy,
  HandoffMaterialization,
  HandoffPackagePlan,
  HandoffPackagePlanManifest,
  HandoffPackagePlanReview,
  HandoffPackagePlanningMaterial,
  HandoffPackagePlanningResult,
  HandoffPackagePlanningSummary,
  HandoffPlanningSession,
  HandoffPackageStartRequirement,
  HandoffPackageStartReadiness,
  HandoffPackageSufficiency,
  HandoffReloadPlanPolicy,
  type HandoffPackagePlanSnapshot,
  type HandoffPackageSnapshot,
} from '../domain/handoff/index.js';

const planSnapshot = (): HandoffPackagePlanSnapshot => ({
  workflowDeclarationId: 'front-review',
  toAgentId: 'reviewer',
  task: {
    requestRefId: 'req-1',
    route: 'workspace_edit_plan',
    instruction: 'Review the workspace edit plan.',
    outputKind: 'workspace_edit_plan',
    schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
  },
  initialLoad: [{
    id: 'file-app',
    kind: 'workspace_file',
    source: 'hydrator',
    label: 'App.tsx',
    path: 'src/App.tsx',
    reason: 'Mentioned file.',
    required: true,
    propagateTo: 'claimed_subagent',
    status: 'loaded',
  }, {
    id: 'tool-result-1',
    kind: 'tool_result',
    source: 'tool_runtime',
    label: 'Tool Result',
    reason: 'Reload include.',
    required: false,
    propagateTo: 'claimed_subagent',
    status: 'loaded',
  }],
  context: {
    initial: [],
    private: [],
    reusable: [{
      id: 'tool-result-1',
      kind: 'tool_result',
      label: 'Tool Result',
      source: 'tool_runtime',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'Reload include.',
    }],
    synthesisOnly: [],
    neverPropagate: [{
      id: 'stale-handoff',
      kind: 'handoff_document',
      label: 'Stale handoff',
      source: 'session_store',
      freshness: 'stale',
      propagation: 'never',
      reason: 'Superseded.',
    }],
  },
  selectedCapabilities: {
    skills: [],
    mcps: [],
    assistantHooks: [],
    runtimePolicyHooks: ['validateHandoffPackage'],
    tools: ['workspace.edit'],
  },
  summary: {
    status: 'ready',
    changedFiles: ['src/App.tsx'],
    decisions: ['route=workspace_edit_plan'],
    blockers: [],
    nextActions: ['Inspect selected context.'],
  },
  requiredBeforeStart: true,
});

describe('HandoffPackage', () => {
  it('reviews continuation state reuse and projects handoff diagnosis in the handoff domain', () => {
    const review = HandoffContinuationReview.from({
      continuationState: {
        id: 'cont-1',
        requestRefId: 'req-1',
        status: 'active',
        title: 'Continue review',
        summary: 'Continue the current handoff review.',
        currentDiagnosis: 'Need fresh runtime trace.',
        changedFiles: [],
        decisions: [],
        rejectedApproaches: [{
          summary: 'Reuse old trace only',
          reason: 'Trace was stale.',
          evidenceRefs: ['ctx-stale'],
        }],
        blockers: [{
          kind: 'missing_context',
          summary: 'Need latest trace.',
        }],
        nextActions: [{
          summary: 'Reload fresh trace.',
          requiredContextKinds: ['runtime_trace'],
        }],
        reusableContextRefs: [],
        staleContextRefs: [{
          id: 'ctx-stale',
          kind: 'runtime_trace',
          label: 'Old trace',
          source: 'runtime_trace',
          freshness: 'stale',
          propagation: 'reusable',
          reason: 'Superseded.',
        }],
        lastHandoffPackageIds: [],
        revision: createInitialHandoffRevision('2026-06-29T00:00:00.000Z'),
        updatedAt: '2026-06-29T00:00:00.000Z',
      },
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
    });

    expect(review.review?.status).toBe('blocked');
    expect(review.refs).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'continuation-cont-1', kind: 'session_summary' }),
      expect.objectContaining({ id: 'ctx-stale', propagation: 'never' }),
    ]));
    expect(review.diagnosis({ excludedRefIds: ['ctx-stale'] })).toEqual({
      currentUnderstanding: 'Need fresh runtime trace.',
      rejectedApproaches: ['Reuse old trace only: Trace was stale.'],
      contextMines: [
        'Old trace: stale context excluded',
        'ctx-stale: excluded by reload plan',
        'missing_context: Need latest trace.',
      ],
    });
    expect(review.nextActions()).toEqual(['Reload fresh trace.']);
  });

  it('materializes companion handoff packages from dynamic workflow context seeds', () => {
    const pkg = HandoffPackage.forCompanion({
      packageId: 'handoff-dynexec-reviewer',
      workflowDeclarationId: 'dynwf-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      nodeId: 'node-reviewer',
      toAgentId: 'reviewer',
      instruction: 'Review primary output.',
      role: 'risk_reviewer',
      expectedOutput: 'workspace_edit_plan',
      nodeSource: 'registered-agent',
      allowedTools: ['workspace_read'],
      contextStrategy: 'selected_context',
      initialContext: [{
        kind: 'sub_agent_run',
        label: 'Primary output',
        required: true,
      }, {
        kind: 'file',
        label: 'App.tsx',
        path: 'src/App.tsx',
        required: true,
      }],
    }).toSnapshot();

    expect(pkg).toMatchObject({
      id: 'handoff-dynexec-reviewer',
      status: 'ready',
      task: {
        outputKind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      },
      selectedCapabilities: {
        tools: ['workspace_read'],
      },
      summary: {
        decisions: expect.arrayContaining([
          'expected_output:workspace_edit_plan',
          'context_strategy:selected_context',
          'source:registered-agent',
        ]),
      },
    });
    expect(pkg.initialContextRefs).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'session_recall', source: 'workflow' }),
      expect.objectContaining({ kind: 'workspace_file', source: 'user_mention', path: 'src/App.tsx' }),
    ]));
    expect(pkg.artifactRefs).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'workspace_edit_plan' }),
      expect.objectContaining({ kind: 'file_digest', refId: 'src/App.tsx' }),
    ]));
  });

  it('applies reload policy and evaluates handoff package sufficiency as a domain collaboration', () => {
    const loads = HandoffContextLoadSet.from([
      planSnapshot().initialLoad[0],
      {
        id: 'tool-result-1',
        kind: 'tool_result',
        source: 'tool_runtime',
        label: 'Tool Result',
        reason: 'Reload include.',
        required: false,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      },
    ]);
    const reloadPlan = HandoffReloadPlanPolicy.from({
      requestIds: ['reload-1'],
      includeRefIds: ['tool-result-1'],
      excludeRefIds: ['stale-handoff'],
      requiredContextKinds: ['workspace_diff'],
      requiresOperatorReview: false,
    });

    const refs = reloadPlan.applyToRefs(loads.toHandoffContextRefs());
    const reloadRequirement = reloadPlan.requirement();
    const sufficiency = HandoffPackageSufficiency.evaluate({
      loads,
      reloadPlan,
      missingReloadKinds: reloadPlan.missingRequiredKinds(refs),
    });

    expect(reloadRequirement.snapshot()).toEqual({
      includeIds: ['tool-result-1'],
      excludeIds: ['stale-handoff'],
      requestIds: ['reload-1'],
      requiredContextKinds: ['workspace_diff'],
      requiresOperatorReview: false,
      hasReloadRequests: true,
    });
    expect(loads.initialLoadWithReloadIncludes(reloadPlan.includeIds()).map(load => load.id)).toEqual([
      'file-app',
      'tool-result-1',
    ]);
    expect(sufficiency.status).toBe('needs_context');
    expect(sufficiency.blockers).toContain('reload request에 필요한 context kind가 부족합니다: workspace_diff');
    (sufficiency.blockers as string[]).push('mutated');
    expect(sufficiency.blockers).not.toContain('mutated');
    expect(sufficiency.readiness().status()).toBe('needs_context');
    expect(sufficiency.readiness().needsContext()).toBe(true);
    expect(sufficiency.readiness().blockers()).toContain(
      'reload request에 필요한 context kind가 부족합니다: workspace_diff',
    );
    const sufficiencySnapshot = sufficiency.snapshot();
    (sufficiencySnapshot.blockers as string[]).push('snapshot-mutated');
    expect(sufficiency.snapshot().blockers).not.toContain('snapshot-mutated');
  });

  it('composes handoff package planning summary as a handoff domain collaboration', () => {
    const summary = HandoffPackagePlanningSummary.compose({
      status: 'ready',
      blockers: [],
      route: 'workspace_edit_plan',
      primaryFlowId: 'front-review',
      handoffContextStrategy: 'full_mission',
      continuationStateId: 'cont-1',
      reloadRequestIds: ['reload-1'],
      continuationReview: {
        status: 'stale',
        score: 0.82,
        reusedRefs: [],
        staleRefs: [],
        rejectedRefs: [],
        blockers: [],
        reasons: [],
      },
      output: {
        kind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      },
      contextRefs: [
        { kind: 'workspace_file', path: 'src/App.tsx' },
        { kind: 'workspace_directory', path: 'src' },
      ],
    });

    expect(HandoffPackageContextStrategy.fromHandoffSpec('full_mission')).toBe('mission_curated_context');
    expect(summary.changedFiles).toEqual(['src/App.tsx']);
    expect(summary.decisions).toEqual(expect.arrayContaining([
      'route=workspace_edit_plan',
      'primaryFlow=front-review',
      'contextStrategy=full_mission->mission_curated_context',
      'continuation=cont-1',
      'reloadRequest=reload-1',
      'stateMatch=82%:stale',
      'output=workspace_edit_plan:WORKSPACE_EDIT_PLAN_SCHEMA',
    ]));
    expect(summary.nextActions).toEqual([
      '수신 agent는 handoff package와 selected context refs를 먼저 검토합니다.',
    ]);
  });

  it('materializes an isolated package snapshot from a package plan', () => {
    const source = planSnapshot();
    const plan = HandoffPackagePlan.fromSnapshot(source);
    (source.initialLoad as HandoffPackagePlanSnapshot['initialLoad'][number][]).push({
      id: 'mutated',
      kind: 'workspace_file',
      source: 'hydrator',
      label: 'mutated',
      reason: 'mutation should not leak.',
      required: true,
      propagateTo: 'claimed_subagent',
      status: 'loaded',
    });

    const pkg = plan.materialize({
      packageId: 'handoff-assembly-front-review',
      budgetExpectedUsage: { explicitFileRefs: 1 },
    });

    expect(plan.materializationRef({ assemblyPlanId: 'assembly-front-review' }).id())
      .toBe('handoff-assembly-front-review-front-review');
    expect(pkg.id).toBe('handoff-assembly-front-review');
    expect(pkg.initialContextRefs.map(ref => ref.id)).toEqual(['file-app', 'tool-result-1']);
    expect(pkg.artifactRefs).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'file_digest', refId: 'file-app' }),
      expect.objectContaining({ kind: 'tool_result', refId: 'tool-result-1' }),
    ]));
    expect(pkg.neverPropagate).toEqual(expect.arrayContaining([
      'full_chat_history',
      'Stale handoff',
    ]));
    expect(pkg.budget.expectedUsage).toEqual({ explicitFileRefs: 1 });
  });

  it('normalizes optional handoff planning and materialization as domain material', () => {
    const loads = HandoffContextLoadSet.from(planSnapshot().initialLoad);
    const continuationReview = HandoffContinuationReview.from({
      route: 'workspace_edit_plan',
    });
    const reloadPlan = HandoffReloadPlanPolicy.from(undefined);
    const material = HandoffPackagePlanningMaterial.from({
      loads,
      continuationReview,
      reloadPlan,
    });
    const emptyOutcome = HandoffPlanningSession.fromOptionalFlow({}).outcome();
    const plannedOutcome = HandoffPlanningSession.fromOptionalFlow({
      flow: {
        workflowDeclarationId: 'front-review',
        toAgentId: 'reviewer',
        task: {
          requestRefId: 'req-1',
          route: 'workspace_edit_plan',
          instruction: 'Review the workspace edit plan.',
          outputKind: 'workspace_edit_plan',
          schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
        },
        primaryFlowId: 'front-review',
        material,
        selectedCapabilities: {
          skills: [],
          mcps: [],
          assistantHooks: [],
          runtimePolicyHooks: ['validateHandoffPackage'],
          tools: ['workspace.edit'],
        },
        contextRefs: [{ kind: 'workspace_file', path: 'src/App.tsx' }],
      },
    }).outcome();
    const missingMaterialization = HandoffMaterialization.fromOptionalPlan({
      assemblyPlanId: 'assembly-1',
    });
    const materialization = HandoffMaterialization.fromOptionalPlan({
      plan: plannedOutcome.plan(),
      assemblyPlanId: 'assembly-1',
      budgetExpectedUsage: { explicitFileRefs: 2 },
      compactAtRatio: 0.7,
    });

    expect(emptyOutcome.hasPlan()).toBe(false);
    expect(emptyOutcome.snapshot()).toEqual({
      plan: undefined,
      continuationReview: undefined,
      filteredRefs: {
        reused: [],
        stale: [],
        rejected: [],
      },
      sufficiency: {
        status: 'ready',
        blockers: [],
      },
      budgetSummary: {
        initialContextRefCount: 0,
        reusableContextRefCount: 0,
        staleContextRefCount: 0,
        rejectedContextRefCount: 0,
      },
    });
    expect(plannedOutcome.hasPlan()).toBe(true);
    expect(plannedOutcome.plan()).toMatchObject({
      workflowDeclarationId: 'front-review',
      summary: {
        status: 'ready',
        changedFiles: ['src/App.tsx'],
      },
    });
    expect(missingMaterialization.hasPackage()).toBe(false);
    expect(missingMaterialization.package()).toBeUndefined();
    expect(materialization.hasPackage()).toBe(true);
    expect(materialization.package()).toMatchObject({
      id: 'handoff-assembly-1-front-review',
      budget: {
        expectedUsage: { explicitFileRefs: 2 },
        compactAtRatio: 0.7,
      },
    });
  });

  it('projects package plan manifest material without exposing review assembly details', () => {
    const manifest = HandoffPackagePlan.fromSnapshot({
      ...planSnapshot(),
      summary: {
        ...planSnapshot().summary,
        status: 'needs_approval',
      },
    }).manifest();

    expect(manifest.snapshot()).toEqual({
      handoffPackageId: 'front-review',
      status: 'needs_approval',
      requiresApproval: true,
    });
    expect(manifest.handoffPackageId()).toBe('front-review');
    expect(manifest.status()).toBe('needs_approval');
    expect(manifest.requiresApproval()).toBe(true);
  });

  it('answers optional package plan manifest material for application projection', () => {
    const plan = {
      ...planSnapshot(),
      summary: {
        ...planSnapshot().summary,
        status: 'needs_context' as const,
      },
    };
    const manifest = HandoffPackagePlanManifest.fromOptionalPlan(plan);

    expect(HandoffPackagePlanManifest.fromOptionalPlan()).toBeUndefined();
    expect(manifest?.snapshot()).toEqual({
      handoffPackageId: 'front-review',
      status: 'needs_context',
      requiresApproval: false,
    });
  });

  it('answers optional package plan review material for runtime task profiling', () => {
    const plan = {
      ...planSnapshot(),
      summary: {
        ...planSnapshot().summary,
        status: 'needs_approval' as const,
      },
    };
    const review = HandoffPackagePlanReview.fromOptionalPlan(plan);

    expect(HandoffPackagePlanReview.fromOptionalPlan()).toBeUndefined();
    expect(review?.snapshot()).toMatchObject({
      workflowDeclarationId: 'front-review',
      status: 'needs_approval',
      requiresApproval: true,
      readiness: {
        status: 'needs_approval',
      },
    });
  });

  it('keeps selected context buckets isolated from package plan internals', () => {
    const plan = HandoffPackagePlan.fromSnapshot(planSnapshot());
    const selected = plan.selectedContext() as unknown as {
      reusable: Array<ReturnType<HandoffPackagePlan['selectedContext']>['reusable'][number]>;
      neverPropagate: Array<ReturnType<HandoffPackagePlan['selectedContext']>['neverPropagate'][number]>;
    };

    selected.reusable.push({
      id: 'mutated-context',
      kind: 'runtime_trace',
      label: 'mutated',
      source: 'runtime_trace',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutation should not leak.',
    });
    selected.neverPropagate[0] = {
      ...selected.neverPropagate[0],
      label: 'mutated stale handoff',
    };

    const nextSelected = plan.selectedContext();

    expect(nextSelected.reusable.map(ref => ref.id)).toEqual(['tool-result-1']);
    expect(nextSelected.neverPropagate[0].label).toBe('Stale handoff');
  });

  it('keeps revision and reload plan snapshots isolated across materialization and package reads', () => {
    const plan = HandoffPackagePlan.fromSnapshot({
      ...planSnapshot(),
      revision: {
        version: 2,
        createdAt: '2026-06-29T00:00:00.000Z',
        updatedAt: '2026-06-30T00:00:00.000Z',
        changes: [{
          at: '2026-06-30T00:00:00.000Z',
          author: 'policy',
          reason: 'Evidence gate requested a reload.',
          changedFields: ['summary'],
        }],
      },
      reloadPlan: {
        requestIds: ['reload-1'],
        includeRefIds: ['tool-result-1'],
        excludeRefIds: ['stale-handoff'],
        requiredContextKinds: ['runtime_trace'],
        requiresOperatorReview: true,
      },
    });
    const materialized = plan.materialize({
      packageId: 'handoff-isolated',
    });

    (materialized.revision?.changes[0].changedFields as string[]).push('mutated');
    (materialized.reloadPlan?.requestIds as string[]).push('mutated');

    const rematerialized = plan.materialize({
      packageId: 'handoff-isolated-again',
    });

    expect(rematerialized.revision?.changes[0].changedFields).toEqual(['summary']);
    expect(rematerialized.reloadPlan?.requestIds).toEqual(['reload-1']);

    const pkg = HandoffPackage.fromSnapshot(materialized);
    const snapshot = pkg.toSnapshot();

    (snapshot.revision?.changes[0].changedFields as string[]).push('package-mutation');
    (snapshot.reloadPlan?.includeRefIds as string[]).push('package-mutation');

    expect(pkg.toSnapshot().revision?.changes[0].changedFields).toEqual(['summary', 'mutated']);
    expect(pkg.toSnapshot().reloadPlan?.includeRefIds).toEqual(['tool-result-1']);
  });

  it('answers package plan readiness before materialization', () => {
    const source = planSnapshot();
    const plan = HandoffPackagePlan.fromSnapshot({
      ...source,
      summary: {
        ...source.summary,
        status: 'needs_approval',
        blockers: ['handoff reload request가 operator review를 요구합니다.'],
      },
    });

    expect(plan.readiness().snapshot()).toEqual({
      status: 'needs_approval',
      ready: false,
      needsContext: false,
      requiresApproval: true,
      blockers: ['handoff reload request가 operator review를 요구합니다.'],
    });
    const readiness = plan.readiness();
    const review = plan.planReview();
    const reviewSnapshot = review.snapshot() as HandoffPackagePlanReviewMutableSnapshot;

    expect(review.workflowDeclarationId()).toBe('front-review');
    expect(review.status()).toBe('needs_approval');
    expect(review.requiresApproval()).toBe(true);
    expect(review.carryoverMaterial()).toEqual({
      status: 'needs_approval',
    });
    expect(review.readiness().snapshot()).toEqual({
      status: 'needs_approval',
      ready: false,
      needsContext: false,
      requiresApproval: true,
      blockers: ['handoff reload request가 operator review를 요구합니다.'],
    });
    expect(reviewSnapshot).toEqual({
      workflowDeclarationId: 'front-review',
      status: 'needs_approval',
      readiness: {
        status: 'needs_approval',
        ready: false,
        needsContext: false,
        requiresApproval: true,
        blockers: ['handoff reload request가 operator review를 요구합니다.'],
      },
      requiresApproval: true,
    });

    reviewSnapshot.readiness.blockers.push('mutated-review');
    (readiness.blockers() as string[]).push('mutated');
    expect(readiness.blockers()).toEqual(['handoff reload request가 operator review를 요구합니다.']);
    expect(review.readiness().blockers()).toEqual(['handoff reload request가 operator review를 요구합니다.']);
    expect(plan.readiness().blocked()).toBe(false);
    expect(plan.status()).toBe('needs_approval');
  });

  it('evaluates whether a handoff package is ready before subagent start', () => {
    expect(HandoffPackageStartRequirement.fromRuntimeMaterial({}).optional()).toBe(true);
    expect(HandoffPackageStartRequirement.fromRuntimeMaterial({
      handoff: { flowId: 'front-review' },
    }).required()).toBe(true);
    expect(HandoffPackageStartRequirement.fromRuntimeMaterial({
      handoff: { flowId: 'front-review' },
    }).dispatchMaterial()).toEqual({
      requiresHandoff: true,
    });

    const missingPermission = HandoffPackageStartReadiness.from({
      requiresHandoff: true,
    }).permission();

    expect(missingPermission.blocked()).toBe(true);
    expect(missingPermission.allowed()).toBe(false);
    expect(missingPermission.snapshot()).toMatchObject({
      decision: 'block',
      traceLabels: ['handoff:missing', 'context:required'],
    });

    const pkg = HandoffPackagePlan.fromSnapshot(planSnapshot()).materialize({
      packageId: 'handoff-ready',
    });

    expect(HandoffPackageStartReadiness.from({
      requiresHandoff: true,
      handoffPackage: pkg,
    }).evaluate()).toEqual({
      decision: 'allow',
      reason: 'handoff package handoff-ready가 2개 초기 context ref를 포함합니다.',
      traceLabels: ['handoff:ready', 'refs:2'],
    });

    const readyPermission = HandoffPackageStartReadiness.from({
      requiresHandoff: true,
      handoffPackage: pkg,
    }).permission();

    expect(readyPermission.allowed()).toBe(true);
    expect(readyPermission.blocked()).toBe(false);
    expect(readyPermission.reason()).toBe('handoff package handoff-ready가 2개 초기 context ref를 포함합니다.');
    expect(readyPermission.traceLabels()).toEqual(['handoff:ready', 'refs:2']);
  });

  it('keeps start readiness isolated from mutable package snapshots', () => {
    const source = HandoffPackagePlan.fromSnapshot(planSnapshot()).materialize({
      packageId: 'handoff-ready',
    }) as HandoffPackageSnapshot;
    const readiness = HandoffPackageStartReadiness.from({
      requiresHandoff: true,
      handoffPackage: source,
    });

    (source.initialContextRefs as HandoffPackageSnapshot['initialContextRefs'][number][]).length = 0;
    (source.summary.blockers as string[]).push('mutated blocker');
    (source as { status: HandoffPackageSnapshot['status'] }).status = 'blocked';

    expect(readiness.evaluate()).toEqual({
      decision: 'allow',
      reason: 'handoff package handoff-ready가 2개 초기 context ref를 포함합니다.',
      traceLabels: ['handoff:ready', 'refs:2'],
    });
  });

  it('answers package readiness as a reusable domain value object', () => {
    const ready = HandoffPackage.fromSnapshot(
      HandoffPackagePlan.fromSnapshot(planSnapshot()).materialize({
        packageId: 'handoff-ready',
      }),
    );

    expect(ready.readiness().snapshot()).toEqual({
      status: 'ready',
      ready: true,
      needsContext: false,
      requiresApproval: false,
      blockers: [],
    });
    expect(ready.needsContext()).toBe(false);
    expect(ready.requiresApproval()).toBe(false);

    const needsContext = HandoffPackage.forCompanion({
      packageId: 'handoff-needs-context',
      workflowDeclarationId: 'front-review',
      requestRefId: 'req-1',
      toAgentId: 'reviewer',
      role: 'reviewer',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      nodeId: 'node-reviewer',
      instruction: 'Review the workspace edit plan.',
      expectedOutput: 'workspace_edit_plan',
      contextStrategy: 'selected_context',
      nodeSource: 'ai-generated',
      initialContext: [],
    });

    expect(needsContext.readiness().snapshot()).toMatchObject({
      status: 'needs_context',
      ready: false,
      needsContext: true,
      requiresApproval: false,
    });
    expect(needsContext.readiness().blocked()).toBe(false);
    expect(needsContext.needsContext()).toBe(true);
  });

  it('answers package summary as a reusable domain value object', () => {
    const pkg = HandoffPackage.fromSnapshot(
      HandoffPackagePlan.fromSnapshot(planSnapshot()).materialize({
        packageId: 'handoff-summary',
      }),
    );

    const summary = pkg.packageSummary();
    const snapshot = summary.snapshot() as HandoffPackageSummaryMutableSnapshot;

    expect(summary.status()).toBe('ready');
    expect(summary.files()).toEqual(['src/App.tsx']);
    expect(summary.fileCount()).toBe(1);
    expect(summary.decisions()).toEqual(['route=workspace_edit_plan']);
    expect(summary.decisionCount()).toBe(1);
    expect(summary.blockers()).toEqual([]);
    expect(summary.blockerCount()).toBe(0);
    expect(summary.nextActions()).toEqual(['Inspect selected context.']);
    expect(summary.nextActionCount()).toBe(1);
    expect(snapshot).toEqual({
      status: 'ready',
      files: ['src/App.tsx'],
      fileCount: 1,
      decisions: ['route=workspace_edit_plan'],
      decisionCount: 1,
      blockers: [],
      blockerCount: 0,
      nextActions: ['Inspect selected context.'],
      nextActionCount: 1,
    });
    expect(pkg.status()).toBe(summary.status());
    expect(pkg.readiness().blockers()).toEqual(summary.blockers());

    snapshot.files.push('mutated.ts');
    snapshot.decisions.push('mutated-decision');
    snapshot.blockers.push('mutated-blocker');
    snapshot.nextActions.push('mutated-next');

    expect(summary.files()).toEqual(['src/App.tsx']);
    expect(summary.decisions()).toEqual(['route=workspace_edit_plan']);
    expect(summary.blockers()).toEqual([]);
    expect(summary.nextActions()).toEqual(['Inspect selected context.']);
  });

  it('answers handoff transfer material as a reusable domain value object', () => {
    const pkg = HandoffPackage.fromSnapshot(
      HandoffPackagePlan.fromSnapshot(planSnapshot()).materialize({
        packageId: 'handoff-transfer',
      }),
    );

    const material = pkg.transferMaterial();
    const snapshot = material.snapshot() as HandoffTransferMaterialMutableSnapshot;

    expect(pkg.ref().snapshot()).toEqual({ id: 'handoff-transfer' });
    expect(material.packageId()).toBe('handoff-transfer');
    expect(material.workflowDeclarationId()).toBe('front-review');
    expect(material.toAgentId()).toBe('reviewer');
    expect(material.task()).toEqual({
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      instruction: 'Review the workspace edit plan.',
      outputKind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
    });
    expect(material.initialContextRefCount()).toBe(2);
    expect(material.artifactRefCount()).toBe(2);
    expect(material.selectedToolCount()).toBe(1);
    expect(material.runtimePolicyHookCount()).toBe(1);
    expect(material.initialContextRefs().map(ref => ref.id)).toEqual(['file-app', 'tool-result-1']);
    expect(material.artifactRefs()).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'file_digest', refId: 'file-app' }),
      expect.objectContaining({ kind: 'tool_result', refId: 'tool-result-1' }),
    ]));
    expect(material.selectedCapabilities()).toEqual({
      skills: [],
      mcps: [],
      assistantHooks: [],
      runtimePolicyHooks: ['validateHandoffPackage'],
      tools: ['workspace.edit'],
    });

    snapshot.task.instruction = 'mutated';
    snapshot.initialContextRefs.length = 0;
    snapshot.artifactRefs.length = 0;
    snapshot.selectedCapabilities.tools.push('mutated-tool');

    expect(material.task().instruction).toBe('Review the workspace edit plan.');
    expect(material.initialContextRefCount()).toBe(2);
    expect(material.initialContextRefs().map(ref => ref.id)).toEqual(['file-app', 'tool-result-1']);
    expect(material.artifactRefCount()).toBe(2);
    expect(material.selectedCapabilities().tools).toEqual(['workspace.edit']);
  });

  it('answers handoff transfer observation as reusable trace material', () => {
    const materialized = HandoffPackagePlan.fromSnapshot({
      ...planSnapshot(),
      continuationStateId: 'state-1',
      fromAgentId: 'primary',
      summary: {
        ...planSnapshot().summary,
        status: 'needs_context',
        blockers: ['missing mission doc'],
      },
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
        includeRefIds: ['tool-result-1'],
        excludeRefIds: ['stale-handoff'],
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: true,
      },
    }).materialize({
      packageId: 'handoff-observation',
    });
    const pkg = HandoffPackage.fromSnapshot(materialized);

    const observation = pkg.transferObservation();
    const snapshot = observation.snapshot() as HandoffTransferObservationMutableSnapshot;

    expect(observation.packageId()).toBe('handoff-observation');
    expect(observation.fromAgentId()).toBe('primary');
    expect(observation.toAgentId()).toBe('reviewer');
    expect(observation.status()).toBe('needs_context');
    expect(observation.route()).toBe('workspace_edit_plan');
    expect(observation.initialContextRefCount()).toBe(2);
    expect(observation.continuation()).toMatchObject({
      stateId: 'state-1',
      status: 'needs_context',
      reusableRefCount: 1,
      staleRefCount: 1,
    });
    expect(observation.filteredContext()).toEqual({
      removedRefCount: 1,
      reasons: ['Stale handoff: Superseded.'],
    });
    expect(observation.revision()).toEqual({
      stateId: 'state-1',
      version: 2,
      reason: 'stale context filtered',
    });
    expect(observation.hasReloadRequests()).toBe(true);
    expect(observation.reloadRequirement().requestIds()).toEqual(['reload-1']);

    snapshot.continuation?.revision?.changes[0]?.changedFields.push('mutated');
    snapshot.filteredContext?.reasons.push('mutated');
    snapshot.reloadPlan?.requestIds.push('mutated');

    expect(observation.continuation()?.revision?.changes[0]?.changedFields).toEqual(['context']);
    expect(observation.filteredContext()?.reasons).toEqual(['Stale handoff: Superseded.']);
    expect(observation.reloadPlan()?.requestIds).toEqual(['reload-1']);
  });

  it('describes handoff load presence as reusable domain value objects', () => {
    const loads = HandoffContextLoadSet.from(planSnapshot().initialLoad);
    const presence = loads.presence();

    expect(presence.hasExplicitHandoffContext()).toBe(true);
    expect(presence.initialContextRefCount()).toBe(1);
    expect(presence.snapshot()).toEqual({
      hasExplicitHandoffContext: true,
      initialContextRefCount: 1,
    });
    expect(loads.hasExplicitHandoffContext()).toBe(true);
  });

  it('collects handoff planning material for reload, filtered refs, sufficiency, and budget reads', () => {
    const loads = HandoffContextLoadSet.from(planSnapshot().initialLoad);
    const continuation = HandoffContinuationReview.from({
      continuationState: {
        id: 'cont-material',
        requestRefId: 'req-1',
        status: 'active',
        title: 'Continue review',
        summary: 'Continue selected work.',
        changedFiles: [],
        decisions: [],
        rejectedApproaches: [],
        blockers: [],
        nextActions: [{
          summary: 'Reload runtime trace.',
          requiredContextKinds: ['runtime_trace'],
        }],
        reusableContextRefs: [{
          id: 'ctx-reusable',
          kind: 'session_summary',
          label: 'Reusable state',
          source: 'session_store',
          freshness: 'fresh',
          propagation: 'reusable',
          reason: 'Still relevant.',
        }],
        staleContextRefs: [{
          id: 'ctx-stale',
          kind: 'runtime_trace',
          label: 'Old trace',
          source: 'runtime_trace',
          freshness: 'stale',
          propagation: 'reusable',
          reason: 'Superseded.',
        }],
        lastHandoffPackageIds: [],
        revision: createInitialHandoffRevision('2026-06-29T00:00:00.000Z'),
        updatedAt: '2026-06-29T00:00:00.000Z',
      },
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
    });
    const material = HandoffPackagePlanningMaterial.from({
      loads,
      continuationReview: continuation,
      reloadPlan: HandoffReloadPlanPolicy.from({
        requestIds: ['reload-1'],
        includeRefIds: ['tool-result-1'],
        excludeRefIds: ['ctx-stale'],
        requiredContextKinds: ['runtime_trace'],
        requiresOperatorReview: false,
      }),
    });
    const snapshot = material.snapshot() as HandoffPackagePlanningMaterialMutableSnapshot;

    expect(material.initialLoad().map(load => load.id)).toEqual(['file-app', 'tool-result-1']);
    expect(material.missingReloadKinds()).toEqual(['runtime_trace']);
    expect(material.readiness().status()).toBe('needs_context');
    expect(material.contextBuckets().neverPropagate.map(ref => ref.id)).toEqual(expect.arrayContaining([
      'ctx-stale',
    ]));
    expect(material.filteredRefs()).toMatchObject({
      reused: [expect.objectContaining({ id: 'ctx-reusable' })],
      stale: [expect.objectContaining({ id: 'ctx-stale' })],
      rejected: [expect.objectContaining({ id: 'ctx-stale' })],
    });
    expect(material.budgetSummary()).toEqual({
      initialContextRefCount: 2,
      reusableContextRefCount: 1,
      staleContextRefCount: 1,
      rejectedContextRefCount: 1,
    });
    expect(material.nextActions()).toEqual(['Reload runtime trace.']);
    const openedPlan = HandoffPackagePlan.open({
      workflowDeclarationId: 'front-review',
      continuationStateId: 'cont-1',
      fromAgentId: 'frontend',
      toAgentId: 'reviewer',
      trigger: 'review',
      handoffContextStrategy: 'full_mission',
      task: planSnapshot().task,
      primaryFlowId: 'primary-flow',
      material,
      selectedCapabilities: planSnapshot().selectedCapabilities,
      contextRefs: [{ kind: 'workspace_file', path: 'src/App.tsx' }],
      revision: createInitialHandoffRevision('2026-06-29T00:00:00.000Z'),
      reloadPlan: {
        requestIds: ['reload-1'],
        includeRefIds: ['tool-result-1'],
        excludeRefIds: ['ctx-stale'],
        requiredContextKinds: ['runtime_trace'],
        requiresOperatorReview: false,
      },
    }).toSnapshot();

    expect(openedPlan).toMatchObject({
      workflowDeclarationId: 'front-review',
      contextStrategy: 'mission_curated_context',
      summary: {
        status: 'needs_context',
        decisions: expect.arrayContaining([
          'primaryFlow=primary-flow',
          'contextStrategy=full_mission->mission_curated_context',
          'reloadRequest=reload-1',
          'output=workspace_edit_plan:WORKSPACE_EDIT_PLAN_SCHEMA',
        ]),
        changedFiles: ['src/App.tsx'],
      },
      initialLoad: expect.arrayContaining([
        expect.objectContaining({ id: 'tool-result-1' }),
      ]),
      reloadPlan: {
        requestIds: ['reload-1'],
      },
    });

    const result = material.planningResult();
    const resultSnapshot = result.snapshot() as HandoffPackagePlanningResultMutableSnapshot;
    resultSnapshot.filteredRefs.reused.push({
      id: 'result-mutated',
      kind: 'session_summary',
      label: 'Mutated',
      source: 'session_store',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutation attempt',
    });
    resultSnapshot.sufficiency.blockers.push('result-mutated');

    expect(result.filteredRefs().reused.map(ref => ref.id)).toEqual(['ctx-reusable']);
    expect(result.sufficiency().blockers).not.toContain('result-mutated');

    snapshot.filteredRefs.reused.push({
      id: 'mutated',
      kind: 'session_summary',
      label: 'Mutated',
      source: 'session_store',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutation attempt',
    });

    expect(material.filteredRefs().reused.map(ref => ref.id)).toEqual(['ctx-reusable']);
  });

  it('represents absent handoff planning material as an empty domain result', () => {
    const result = HandoffPackagePlanningResult.empty();
    const snapshot = result.snapshot() as HandoffPackagePlanningResultMutableSnapshot;

    snapshot.filteredRefs.reused.push({
      id: 'mutated',
      kind: 'session_summary',
      label: 'Mutated',
      source: 'session_store',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutation attempt',
    });
    snapshot.sufficiency.blockers.push('mutated');

    expect(result.filteredRefs()).toEqual({ reused: [], stale: [], rejected: [] });
    expect(result.sufficiency()).toEqual({ status: 'ready', blockers: [] });
    expect(result.budgetSummary()).toEqual({
      initialContextRefCount: 0,
      reusableContextRefCount: 0,
      staleContextRefCount: 0,
      rejectedContextRefCount: 0,
    });
  });
});

type HandoffPackageSummaryMutableSnapshot = ReturnType<ReturnType<HandoffPackage['packageSummary']>['snapshot']> & {
  files: string[];
  decisions: string[];
  blockers: string[];
  nextActions: string[];
};

type HandoffTransferMaterialMutableSnapshot = ReturnType<ReturnType<HandoffPackage['transferMaterial']>['snapshot']> & {
  task: {
    instruction: string;
  };
  initialContextRefs: HandoffPackageSnapshot['initialContextRefs'][number][];
  artifactRefs: HandoffPackageSnapshot['artifactRefs'][number][];
  selectedCapabilities: {
    tools: string[];
  };
};

type HandoffTransferObservationMutableSnapshot = ReturnType<ReturnType<HandoffPackage['transferObservation']>['snapshot']> & {
  continuation?: {
    revision?: {
      changes: {
        changedFields: string[];
      }[];
    };
  };
  filteredContext?: {
    reasons: string[];
  };
  reloadPlan?: {
    requestIds: string[];
  };
};

type HandoffPackagePlanningMaterialMutableSnapshot = ReturnType<HandoffPackagePlanningMaterial['snapshot']> & {
  filteredRefs: {
    reused: ReturnType<HandoffPackagePlanningMaterial['filteredRefs']>['reused'][number][];
  };
};

type HandoffPackagePlanningResultMutableSnapshot = ReturnType<ReturnType<HandoffPackagePlanningMaterial['planningResult']>['snapshot']> & {
  filteredRefs: {
    reused: ReturnType<HandoffPackagePlanningMaterial['filteredRefs']>['reused'][number][];
  };
  sufficiency: {
    blockers: string[];
  };
};

type HandoffPackagePlanReviewMutableSnapshot = ReturnType<ReturnType<HandoffPackagePlan['planReview']>['snapshot']> & {
  readiness: {
    blockers: string[];
  };
};
