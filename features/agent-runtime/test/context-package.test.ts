import { describe, expect, it } from 'vitest';
import {
  ContextPackage,
  type ContextPackageFindingSnapshot,
  ContextPackageRequiredLoadState,
  ContextPackageLoadPlan,
  ContextPackageSupportFindingState,
  type ContextPackageSnapshot,
  RuntimeContextInspectionOutcome,
  RuntimeContextRiskMaterialCandidate,
} from '../domain/context-package/index.js';

const snapshot = (): ContextPackageSnapshot => ({
  id: 'ctxpkg-1',
  requestRefId: 'req-1',
  loads: [
    {
      id: 'context-agent',
      kind: 'agent_instruction',
      label: 'Agent',
      required: true,
      status: 'planned',
    },
    {
      id: 'context-file',
      kind: 'workspace_file',
      label: 'src/App.tsx',
      required: true,
      status: 'loaded',
    },
    {
      id: 'context-stale',
      kind: 'handoff_document',
      label: 'stale',
      required: false,
      status: 'failed',
    },
  ],
  handoff: {
    workflowDeclarationId: 'front-review',
    status: 'needs_approval',
    continuationStateId: 'cont-1',
    initialContextRefCount: 2,
    reusableContextRefCount: 1,
    neverPropagateRefCount: 1,
  },
  reloadPlan: {
    requestIds: ['reload-1'],
    includeRefCount: 1,
    excludeRefCount: 1,
    requiresOperatorReview: true,
  },
  budget: {
    limits: { context: 10 },
    expectedUsage: { explicitFileRefs: 1 },
  },
});

describe('ContextPackage', () => {
  it('exposes context risk material for runtime task profile derivation', () => {
    const outcome = RuntimeContextInspectionOutcome.from({
      status: 'warning',
      budget: {
        usedByKind: {},
        exceededKinds: [],
      },
      missingContext: [{
        code: 'missing_file',
        message: 'Expected source file was not loaded.',
      }],
      riskyContext: [{
        code: 'secret_like_context',
        message: 'Sensitive context was detected.',
      }],
      misplacedContext: [{
        code: 'private_context',
        message: 'Private context should not propagate.',
      }],
      recommendations: [],
      traceSummary: 'warning',
    });

    expect(outcome.riskMaterial()).toEqual({
      status: 'warning',
      missingContextCount: 1,
      riskyContextCount: 1,
      misplacedContextCount: 1,
    });
  });

  it('selects optional inspection risk material inside the context package domain', () => {
    const report = {
      status: 'warning' as const,
      budget: {
        usedByKind: {},
        exceededKinds: [],
      },
      missingContext: [{
        code: 'missing_file',
        message: 'Expected source file was not loaded.',
      }],
      riskyContext: [],
      misplacedContext: [],
      recommendations: [],
      traceSummary: 'warning',
    };
    const candidate = RuntimeContextRiskMaterialCandidate.fromOptionalInspection(report);
    report.missingContext[0] = {
      code: 'mutated',
      message: 'Mutated after candidate creation.',
    };

    expect(RuntimeContextRiskMaterialCandidate.fromOptionalInspection().material()).toBeUndefined();
    expect(candidate.material()).toEqual({
      status: 'warning',
      missingContextCount: 1,
      riskyContextCount: 0,
      misplacedContextCount: 0,
    });
  });

  it('plans context loads from evidence refs inside the context package domain', () => {
    const fileLoad = ContextPackageLoadPlan.fromEvidenceRef({
      kind: 'workspace_file',
      path: 'src/App.tsx',
      name: 'App.tsx',
      content: 'export function App() {\n  return null;\n}',
    }, 1);
    const runLoad = ContextPackageLoadPlan.fromEvidenceRef({
      kind: 'sub_agent_run',
      runId: 'run-1',
      label: 'Review run',
      outputContent: 'Reviewed result',
      recalled: true,
    }, 2);
    const messageLoad = ContextPackageLoadPlan.fromEvidenceRef({
      kind: 'chat_message',
      id: 'msg-1',
      label: 'User message',
      excerpt: 'Please continue',
      content: 'Please continue the previous work.',
    }, 3);

    expect(fileLoad).toMatchObject({
      id: 'context-1',
      kind: 'workspace_file',
      source: 'hydrator',
      budgetKind: 'explicitFileRefs',
      required: true,
      propagateTo: 'claimed_subagent',
      digest: expect.stringMatching(/^ctx-[0-9a-f]{8}-\d+$/),
      range: { startLine: 1, endLine: 3 },
    });
    expect(runLoad).toMatchObject({
      kind: 'session_recall',
      source: 'session_store',
      budgetKind: 'sessionRecall',
      required: false,
    });
    expect(messageLoad).toMatchObject({
      kind: 'workspace_context_file',
      source: 'user_mention',
      propagateTo: 'orchestrator',
    });
  });

  it('plans workspace, agent, and continuation loads as context package decisions', () => {
    expect(ContextPackageLoadPlan.workspaceRoot({
      workspacePath: '/workspace',
      required: true,
    })).toMatchObject({
      id: 'context-workspace-root',
      kind: 'workspace_root',
      required: true,
    });
    expect(ContextPackageLoadPlan.agentInstruction({
      agent: { id: 'frontend', name: 'Frontend Agent' },
      agentSource: 'compiled-artifact',
    })).toMatchObject({
      id: 'context-agent-frontend',
      kind: 'agent_instruction',
      source: 'artifact',
      status: 'planned',
    });
    expect(ContextPackageLoadPlan.continuationState({
      continuationState: {
        id: 'cont-1',
        title: 'Previous run',
        summary: 'Continue previous work.',
        decisions: [{ summary: 'Use existing styles.' }],
        nextActions: [{ summary: 'Patch App.tsx.' }],
      },
    })).toMatchObject({
      id: 'context-continuation-cont-1',
      kind: 'session_recall',
      source: 'session_store',
      digest: expect.stringMatching(/^ctx-[0-9a-f]{8}-\d+$/),
    });
  });

  it('collects runtime material load plans as an immutable context package value object', () => {
    const planSet = ContextPackageLoadPlan.fromRuntimeMaterial({
      workspacePath: '/workspace',
      requiresWorkspaceRoot: true,
      agent: { id: 'frontend', name: 'Frontend Agent' },
      agentSource: 'compiled-artifact',
      continuationState: {
        id: 'cont-1',
        title: 'Previous run',
        summary: 'Continue previous work.',
        decisions: [{ summary: 'Use existing styles.' }],
        nextActions: [{ summary: 'Patch App.tsx.' }],
      },
      evidenceRefs: [{
        kind: 'workspace_file',
        path: 'src/App.tsx',
        name: 'App.tsx',
        content: 'export function App() {\n  return null;\n}',
      }],
    });
    const snapshot = planSet.snapshot();
    const loads = planSet.loads();

    expect(planSet.loadCount()).toBe(4);
    expect(planSet.requiredLoadIds()).toEqual([
      'context-workspace-root',
      'context-agent-frontend',
      'context-0',
    ]);
    expect(loads.map(load => load.kind)).toEqual([
      'workspace_root',
      'agent_instruction',
      'session_recall',
      'workspace_file',
    ]);

    (snapshot.loads as unknown as { id: string }[])[0] = { id: 'mutated' };

    expect(planSet.loads()[0]?.id).toBe('context-workspace-root');
  });

  it('summarizes context loads, handoff state, reload requests, and budget', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());

    expect(pkg.ref().snapshot()).toEqual({ id: 'ctxpkg-1' });
    expect(pkg.loadCount()).toBe(3);
    expect(pkg.requiredLoadIds()).toEqual(['context-agent', 'context-file']);
    expect(pkg.failedLoadIds()).toEqual(['context-stale']);
    expect(pkg.handoffStatus()).toBe('needs_approval');
    expect(pkg.reloadRequestIds()).toEqual(['reload-1']);
    expect(pkg.requiresOperatorReview()).toBe(true);
  });

  it('answers load coverage as a reusable domain value object while preserving read wrappers', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const coverage = pkg.loadCoverage();
    const coverageSnapshot = coverage.snapshot();

    expect(coverage.loadCount()).toBe(3);
    expect(coverage.requiredLoadIds()).toEqual(['context-agent', 'context-file']);
    expect(coverage.failedLoadIds()).toEqual(['context-stale']);
    expect(coverageSnapshot).toEqual({
      loadCount: 3,
      requiredLoadIds: ['context-agent', 'context-file'],
      failedLoadIds: ['context-stale'],
    });

    (coverageSnapshot.requiredLoadIds as string[]).push('mutated');
    (coverageSnapshot.failedLoadIds as string[]).push('mutated');

    expect(coverage.requiredLoadIds()).toEqual(['context-agent', 'context-file']);
    expect(coverage.failedLoadIds()).toEqual(['context-stale']);
    expect(pkg.loadCount()).toBe(coverage.loadCount());
    expect(pkg.requiredLoadIds()).toEqual(coverage.requiredLoadIds());
    expect(pkg.failedLoadIds()).toEqual(coverage.failedLoadIds());
  });

  it('answers handoff state as a reusable domain value object while preserving read wrappers', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const handoffState = pkg.handoffState();
    const handoffSnapshot = handoffState.snapshot();

    expect(handoffState.hasHandoff()).toBe(true);
    expect(handoffState.workflowDeclarationId()).toBe('front-review');
    expect(handoffState.status()).toBe('needs_approval');
    expect(handoffState.continuationStateId()).toBe('cont-1');
    expect(handoffState.initialContextRefCount()).toBe(2);
    expect(handoffState.reusableContextRefCount()).toBe(1);
    expect(handoffState.neverPropagateRefCount()).toBe(1);
    expect(handoffState.ready()).toBe(false);
    expect(handoffState.blocked()).toBe(false);
    expect(handoffState.needsContext()).toBe(false);
    expect(handoffState.requiresApproval()).toBe(true);
    expect(handoffSnapshot).toEqual({
      hasHandoff: true,
      workflowDeclarationId: 'front-review',
      status: 'needs_approval',
      continuationStateId: 'cont-1',
      initialContextRefCount: 2,
      reusableContextRefCount: 1,
      neverPropagateRefCount: 1,
      ready: false,
      blocked: false,
      needsContext: false,
      requiresApproval: true,
    });

    (handoffSnapshot as { status?: string }).status = 'ready';

    expect(handoffState.status()).toBe('needs_approval');
    expect(pkg.handoffStatus()).toBe(handoffState.status());
  });

  it('answers reload state as a reusable domain value object while preserving read wrappers', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const reloadState = pkg.reloadState();
    const reloadSnapshot = reloadState.snapshot();

    expect(reloadState.hasReloadPlan()).toBe(true);
    expect(reloadState.requestIds()).toEqual(['reload-1']);
    expect(reloadState.requestCount()).toBe(1);
    expect(reloadState.includeRefCount()).toBe(1);
    expect(reloadState.excludeRefCount()).toBe(1);
    expect(reloadState.requiresOperatorReview()).toBe(true);
    expect(reloadSnapshot).toEqual({
      hasReloadPlan: true,
      requestIds: ['reload-1'],
      requestCount: 1,
      includeRefCount: 1,
      excludeRefCount: 1,
      requiresOperatorReview: true,
    });

    (reloadSnapshot.requestIds as string[]).push('mutated');

    expect(reloadState.requestIds()).toEqual(['reload-1']);
    expect(pkg.reloadRequestIds()).toEqual(reloadState.requestIds());
    expect(pkg.requiresOperatorReview()).toBe(reloadState.requiresOperatorReview());
  });

  it('assembles a context package from loaded refs and handoff collaboration state', () => {
    const pkg = ContextPackage.fromAssembly({
      planId: 'assembly-1',
      requestRefId: 'req-1',
      contextLoads: [
        {
          id: 'context-file',
          kind: 'workspace_file',
          source: 'hydrator',
          label: 'src/App.tsx',
          reason: 'Selected file.',
          required: true,
          propagateTo: 'claimed_subagent',
          status: 'loaded',
          path: 'src/App.tsx',
          digest: 'ctx-file',
        },
        {
          id: 'context-chat',
          kind: 'workspace_context_file',
          source: 'user_mention',
          label: 'User message',
          reason: 'Selected message.',
          required: false,
          propagateTo: 'orchestrator',
          status: 'loaded',
        },
      ],
      handoff: {
        workflowDeclarationId: 'front-review',
        continuationStateId: 'cont-1',
        summary: { status: 'needs_context' },
        initialLoad: [{ id: 'context-file' }, { id: 'context-chat' }],
        context: {
          reusable: [{ id: 'context-file' }],
          neverPropagate: [{ id: 'secret-note' }],
        },
        reloadPlan: {
          requestIds: ['reload-1', 'reload-2'],
          includeRefIds: ['context-file'],
          excludeRefIds: ['secret-note'],
          requiresOperatorReview: true,
        },
      },
      budget: {
        limits: { context: 12 },
        expectedUsage: { explicitFileRefs: 1 },
      },
    });

    expect(pkg.toSnapshot()).toEqual({
      id: 'assembly-1-context-package',
      requestRefId: 'req-1',
      loads: [
        {
          id: 'context-file',
          kind: 'workspace_file',
          label: 'src/App.tsx',
          required: true,
          status: 'loaded',
        },
        {
          id: 'context-chat',
          kind: 'workspace_context_file',
          label: 'User message',
          required: false,
          status: 'loaded',
        },
      ],
      handoff: {
        workflowDeclarationId: 'front-review',
        status: 'needs_context',
        continuationStateId: 'cont-1',
        initialContextRefCount: 2,
        reusableContextRefCount: 1,
        neverPropagateRefCount: 1,
      },
      reloadPlan: {
        requestIds: ['reload-1', 'reload-2'],
        includeRefCount: 1,
        excludeRefCount: 1,
        requiresOperatorReview: true,
      },
      budget: {
        limits: { context: 12 },
        expectedUsage: { explicitFileRefs: 1 },
      },
    });
  });

  it('normalizes missing assembly budget inside the context package root', () => {
    const pkg = ContextPackage.fromAssembly({
      planId: 'assembly-budgetless',
      requestRefId: 'req-budgetless',
      contextLoads: [],
    });
    const snapshot = pkg.toSnapshot();
    (snapshot.budget.limits as Record<string, number>).mutated = 1;

    expect(pkg.toSnapshot().budget).toEqual({
      limits: {},
      expectedUsage: undefined,
    });
  });

  it('answers budget as a reusable domain value object', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const budget = pkg.budget();
    const budgetSnapshot = budget.snapshot();

    expect(budget.empty()).toBe(false);
    expect(budget.limits()).toEqual({ context: 10 });
    expect(budget.expectedUsage()).toEqual({ explicitFileRefs: 1 });
    expect(budgetSnapshot).toEqual({
      limits: { context: 10 },
      expectedUsage: { explicitFileRefs: 1 },
    });

    (budgetSnapshot.limits as Record<string, number>).context = 99;
    (budgetSnapshot.expectedUsage as Record<string, number>).explicitFileRefs = 99;

    expect(budget.limits()).toEqual({ context: 10 });
    expect(budget.expectedUsage()).toEqual({ explicitFileRefs: 1 });
  });

  it('returns isolated snapshots', () => {
    const source = snapshot();
    const pkg = ContextPackage.fromSnapshot(source);
    (source.loads as ContextPackageSnapshot['loads'][number][]).push({
      id: 'mutated',
      kind: 'workspace_file',
      label: 'mutated',
      required: false,
      status: 'loaded',
    });
    (source.reloadPlan?.requestIds as string[]).push('reload-mutated');

    const cloned = pkg.toSnapshot();
    (cloned.loads as ContextPackageSnapshot['loads'][number][]).push({
      id: 'snapshot-mutated',
      kind: 'workspace_file',
      label: 'snapshot-mutated',
      required: false,
      status: 'loaded',
    });

    expect(pkg.loadCount()).toBe(3);
    expect(pkg.reloadRequestIds()).toEqual(['reload-1']);
  });

  it('includes new context loads through the root and prevents duplicates', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-1',
      requestRefId: 'req-1',
      loads: [],
      budget: { limits: {} },
    });

    pkg.include({
      id: 'context-file',
      kind: 'workspace_file',
      label: 'src/App.tsx',
      required: true,
      status: 'loaded',
    });

    expect(pkg.requiredLoadIds()).toEqual(['context-file']);
    expect(() => pkg.include({
      id: 'context-file',
      kind: 'workspace_file',
      label: 'src/App.tsx',
      required: true,
      status: 'loaded',
    })).toThrow('already contains this load');
  });

  it('records findings and reload requests for known material', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-1',
      requestRefId: 'req-1',
      loads: [
        {
          id: 'context-stale',
          kind: 'workspace_file',
          label: 'src/Old.ts',
          required: true,
          status: 'loaded',
        },
      ],
      budget: { limits: {} },
    });

    pkg.reject('context-stale', {
      id: 'finding-stale',
      kind: 'stale',
      summary: 'Context is stale.',
    });
    pkg.requestReload({
      id: 'reload-stale',
      itemRefId: 'context-stale',
      requiresOperatorReview: true,
    });

    expect(pkg.toSnapshot()).toMatchObject({
      findings: [
        {
          id: 'finding-stale',
          kind: 'stale',
          itemRefId: 'context-stale',
        },
      ],
      reloadPlan: {
        requestIds: ['reload-stale'],
        requiresOperatorReview: true,
      },
    });
    expect(pkg.canSupport()).toMatchObject({
      supported: false,
      findingIds: ['finding-stale'],
      requiresOperatorReview: true,
    });
  });

  it('rejects duplicate findings inside the context package aggregate', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-duplicate-finding',
      requestRefId: 'req-duplicate-finding',
      loads: [
        {
          id: 'context-stale',
          kind: 'workspace_file',
          label: 'src/Old.ts',
          required: true,
          status: 'loaded',
        },
      ],
      findings: [{
        id: 'finding-stale',
        kind: 'stale',
        summary: 'Context is stale.',
        itemRefId: 'context-stale',
      }],
      budget: { limits: {} },
    });

    expect(() => pkg.recordFinding({
      id: 'finding-stale',
      kind: 'missing',
      summary: 'Duplicate finding.',
      itemRefId: 'context-stale',
    })).toThrow('already contains this finding');
  });

  it('rejects duplicate reload requests inside the context package aggregate', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-duplicate-reload',
      requestRefId: 'req-duplicate-reload',
      loads: [
        {
          id: 'context-stale',
          kind: 'workspace_file',
          label: 'src/Old.ts',
          required: true,
          status: 'loaded',
        },
      ],
      reloadPlan: {
        requestIds: ['reload-stale'],
        includeRefCount: 0,
        excludeRefCount: 0,
        requiresOperatorReview: false,
      },
      budget: { limits: {} },
    });

    expect(() => pkg.requestReload({
      id: 'reload-stale',
      itemRefId: 'context-stale',
    })).toThrow('already contains this reload request');
  });

  it('answers findings as a reusable domain value object while preserving support behavior', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-1',
      requestRefId: 'req-1',
      loads: [
        {
          id: 'context-stale',
          kind: 'workspace_file',
          label: 'src/Old.ts',
          required: true,
          status: 'loaded',
        },
      ],
      findings: [
        {
          id: 'finding-stale',
          kind: 'stale',
          summary: 'Context is stale.',
          itemRefId: 'context-stale',
        },
        {
          id: 'finding-redundant',
          kind: 'redundant',
          summary: 'Context is redundant.',
        },
      ],
      budget: { limits: {} },
    });

    const findings = pkg.findingReview();
    const snapshot = findings.snapshot() as ContextPackageFindingsMutableSnapshot;
    const projected = findings.findings() as ContextPackageFindingsMutableSnapshot['findings'];

    expect(findings.hasFindings()).toBe(true);
    expect(findings.findingCount()).toBe(2);
    expect(findings.findingIds()).toEqual(['finding-stale', 'finding-redundant']);
    expect(findings.itemRefIds()).toEqual(['context-stale']);
    expect(findings.supportBlockingFindingIds()).toEqual(['finding-stale']);
    expect(snapshot).toEqual({
      findings: [
        {
          id: 'finding-stale',
          kind: 'stale',
          summary: 'Context is stale.',
          itemRefId: 'context-stale',
        },
        {
          id: 'finding-redundant',
          kind: 'redundant',
          summary: 'Context is redundant.',
        },
      ],
      findingCount: 2,
      findingIds: ['finding-stale', 'finding-redundant'],
      itemRefIds: ['context-stale'],
      supportBlockingFindingIds: ['finding-stale'],
    });
    expect(pkg.canSupport()).toMatchObject({
      supported: false,
      findingIds: ['finding-stale'],
    });

    snapshot.findings[0].summary = 'mutated';
    snapshot.findingIds.push('mutated');
    snapshot.itemRefIds.push('mutated');
    snapshot.supportBlockingFindingIds.push('mutated');
    projected[0].summary = 'projected-mutated';

    expect(findings.findingIds()).toEqual(['finding-stale', 'finding-redundant']);
    expect(findings.itemRefIds()).toEqual(['context-stale']);
    expect(findings.supportBlockingFindingIds()).toEqual(['finding-stale']);
    expect(pkg.findingsSnapshot()[0].summary).toBe('Context is stale.');
  });

  it('answers support as a reusable domain value object while preserving compatibility snapshot', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const support = pkg.support();

    expect(support.supported()).toBe(false);
    expect(support.missingRequiredLoadIds()).toEqual(['context-agent']);
    expect(support.failedRequiredLoadIds()).toEqual([]);
    expect(support.findingIds()).toEqual([]);
    expect(support.requiresOperatorReview()).toBe(true);
    expect(pkg.canSupport()).toEqual(support.snapshot());
  });

  it('keeps support read collections isolated from external mutation', () => {
    const pkg = ContextPackage.fromSnapshot(snapshot());
    const support = pkg.support();

    (support.missingRequiredLoadIds() as string[]).push('mutated');
    (support.failedRequiredLoadIds() as string[]).push('mutated');
    (support.findingIds() as string[]).push('mutated');

    expect(support.missingRequiredLoadIds()).toEqual(['context-agent']);
    expect(support.failedRequiredLoadIds()).toEqual([]);
    expect(support.findingIds()).toEqual([]);
  });

  it('describes required load state and support findings as reusable support material', () => {
    const requiredLoads = ContextPackageRequiredLoadState.from([
      {
        id: 'context-agent',
        kind: 'agent_instruction',
        label: 'Agent',
        required: true,
        status: 'planned',
      },
      {
        id: 'context-file',
        kind: 'workspace_file',
        label: 'src/App.tsx',
        required: true,
        status: 'failed',
      },
      {
        id: 'context-optional',
        kind: 'handoff',
        label: 'optional',
        required: false,
        status: 'failed',
      },
    ]);
    const findings = ContextPackageSupportFindingState.from([
      {
        id: 'finding-stale',
        kind: 'stale',
        summary: 'Context is stale.',
      },
      {
        id: 'finding-risky',
        kind: 'risky',
        summary: 'Context is risky but not support-blocking.',
      },
    ]);

    const requiredLoadSnapshot = requiredLoads.snapshot() as ContextPackageRequiredLoadStateMutableSnapshot;
    const findingSnapshot = findings.snapshot() as ContextPackageSupportFindingStateMutableSnapshot;
    requiredLoadSnapshot.missingRequiredLoadIds.push('mutated');
    requiredLoadSnapshot.failedRequiredLoadIds.push('mutated');
    findingSnapshot.findingIds.push('mutated');

    expect(requiredLoads.supportsRequiredLoads()).toBe(false);
    expect(requiredLoads.missingRequiredLoadIds()).toEqual(['context-agent']);
    expect(requiredLoads.failedRequiredLoadIds()).toEqual(['context-file']);
    expect(findings.hasSupportBlockingFinding()).toBe(true);
    expect(findings.findingIds()).toEqual(['finding-stale']);
  });

  it('answers runtime material summary as a reusable domain value object', () => {
    const pkg = ContextPackage.fromSnapshot({
      ...snapshot(),
      findings: [{
        id: 'finding-stale',
        kind: 'stale',
        summary: 'Context is stale.',
        itemRefId: 'context-file',
      }],
    });

    const summary = pkg.materialSummary();
    const summarySnapshot = summary.snapshot() as ContextPackageMaterialSummaryMutableSnapshot;

    summarySnapshot.loadCoverage.requiredLoadIds.push('mutated');
    summarySnapshot.reloadState.requestIds.push('mutated');
    summarySnapshot.findings.findingIds.push('mutated');
    summarySnapshot.support.findingIds.push('mutated');

    expect(summary.supported()).toBe(false);
    expect(summary.requiresOperatorReview()).toBe(true);
    expect(summary.hasHandoff()).toBe(true);
    expect(summary.needsHandoffContext()).toBe(false);
    expect(summary.hasReloadRequests()).toBe(true);
    expect(summary.loadCount()).toBe(3);
    expect(summary.handoffStatus()).toBe('needs_approval');
    expect(summary.reloadRequestCount()).toBe(1);
    expect(summary.hasSupportBlockingFindings()).toBe(true);
    expect(summary.missingRequiredLoadIds()).toEqual(['context-agent']);
    expect(summary.failedRequiredLoadIds()).toEqual([]);
    expect(summary.reloadRequestIds()).toEqual(['reload-1']);
    expect(summary.findingIds()).toEqual(['finding-stale']);
    expect(pkg.canSupport()).toEqual(summary.snapshot().support);
    expect(pkg.requiredLoadIds()).toEqual(['context-agent', 'context-file']);
    expect(pkg.reloadRequestIds()).toEqual(['reload-1']);
    expect(pkg.findingReview().findingIds()).toEqual(['finding-stale']);
  });

  it('requires reload requests to target known material, finding, or continuation', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-1',
      requestRefId: 'req-1',
      loads: [],
      budget: { limits: {} },
    });

    expect(() => pkg.requestReload({
      id: 'reload-unknown',
      itemRefId: 'missing-context',
    })).toThrow('must target known material');
  });

  it('links handoff continuation without owning handoff internals', () => {
    const pkg = ContextPackage.fromSnapshot({
      id: 'ctxpkg-1',
      requestRefId: 'req-1',
      loads: [],
      budget: { limits: {} },
    });

    pkg.linkContinuation({
      id: 'handoff-1',
      continuationStateId: 'state-1',
    });
    pkg.requestReload({
      id: 'reload-continuation',
    });

    expect(pkg.toSnapshot()).toMatchObject({
      continuation: {
        handoffPackageRef: 'handoff-1',
        continuationStateId: 'state-1',
      },
      reloadPlan: {
        requestIds: ['reload-continuation'],
      },
    });
  });
});

type ContextPackageFindingsMutableSnapshot = ReturnType<ReturnType<ContextPackage['findingReview']>['snapshot']> & {
  findings: Array<Omit<ContextPackageFindingSnapshot, 'summary'> & {
    summary: string;
  }>;
  findingIds: string[];
  itemRefIds: string[];
  supportBlockingFindingIds: string[];
};

type ContextPackageRequiredLoadStateMutableSnapshot = ReturnType<ContextPackageRequiredLoadState['snapshot']> & {
  missingRequiredLoadIds: string[];
  failedRequiredLoadIds: string[];
};

type ContextPackageSupportFindingStateMutableSnapshot = ReturnType<ContextPackageSupportFindingState['snapshot']> & {
  findingIds: string[];
};

type ContextPackageMaterialSummaryMutableSnapshot = ReturnType<ReturnType<ContextPackage['materialSummary']>['snapshot']> & {
  loadCoverage: {
    loadCount: number;
    requiredLoadIds: string[];
    failedLoadIds: string[];
  };
  reloadState: {
    hasReloadPlan: boolean;
    requestIds: string[];
    requestCount: number;
    includeRefCount: number;
    excludeRefCount: number;
    requiresOperatorReview: boolean;
  };
  findings: {
    findings: Array<Omit<ContextPackageFindingSnapshot, 'summary'> & {
      summary: string;
    }>;
    findingCount: number;
    findingIds: string[];
    itemRefIds: string[];
    supportBlockingFindingIds: string[];
  };
  support: {
    supported: boolean;
    missingRequiredLoadIds: string[];
    failedRequiredLoadIds: string[];
    findingIds: string[];
    requiresOperatorReview: boolean;
  };
};
