import { describe, expect, it } from 'vitest';
import {
  createDefaultHandoffEvidenceRules,
  HandoffEvidenceGateEvaluator,
  HandoffEvidencePackageView,
  HandoffEvidenceReloadAssessment,
  HandoffEvidenceTraceSet,
  HandoffReloadRequestMaterializer,
} from '../domain/handoff/index.js';
import type {
  HandoffEvidenceRule,
  HandoffReloadRequest,
  HandoffPackageSnapshot,
} from '../domain/handoff/index.js';

function handoffPackage(input?: Partial<HandoffPackageSnapshot>): HandoffPackageSnapshot {
  return {
    id: 'handoff-coverage',
    workflowDeclarationId: 'workflow-1',
    continuationStateId: 'continuation-1',
    fromAgentId: 'frontend',
    toAgentId: 'reviewer',
    status: 'needs_context',
    task: {
      requestRefId: 'request-1',
      route: 'workspace_edit_plan',
      instruction: 'Review the proposed workspace edit.',
      outputKind: 'text',
    },
    initialContextRefs: [],
    artifactRefs: [],
    context: {
      initial: [],
      private: [],
      reusable: [],
      synthesisOnly: [],
      neverPropagate: [],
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
      files: ['src/App.tsx'],
      decisions: ['stateMatch=42%:blocked'],
      blockers: ['missing latest runtime trace'],
      next: ['reload context'],
    },
    budget: {
      compactAtRatio: 0.8,
    },
    neverPropagate: [],
    ...input,
  };
}

describe('HandoffEvidenceCoverage', () => {
  it('describes reusable handoff evidence decisions from the package view', () => {
    const view = HandoffEvidencePackageView.from(handoffPackage());
    const coverage = view.coverage();

    expect(coverage.hasContinuationState()).toBe(true);
    expect(coverage.producesWorkspaceEditPlan()).toBe(true);
    expect(coverage.requiresReviewBeforeReload()).toBe(true);
    expect(coverage.hasBlockedContinuationMatch()).toBe(true);
    expect(coverage.reloadAnchorRef()).toBe('continuation-1');
    expect(coverage.reviewMissingEvidence()).toEqual(['missing latest runtime trace']);
    expect(coverage.snapshot()).toEqual({
      hasContinuationState: true,
      producesWorkspaceEditPlan: true,
      requiresReviewBeforeReload: true,
      hasBlockedContinuationMatch: true,
      reloadAnchorRef: 'continuation-1',
      reviewMissingEvidence: ['missing latest runtime trace'],
    });
  });

  it('keeps existing package view boolean methods as compatibility wrappers', () => {
    const view = HandoffEvidencePackageView.from(
      handoffPackage({
        continuationStateId: undefined,
        status: 'ready',
        task: {
          requestRefId: 'request-1',
          route: 'model_response',
          instruction: 'Answer the user.',
          outputKind: 'text',
        },
        summary: {
          status: 'ready',
          files: [],
          decisions: [],
          blockers: [],
          next: [],
        },
      }),
    );

    expect(view.hasContinuationState()).toBe(false);
    expect(view.producesWorkspaceEditPlan()).toBe(false);
    expect(view.requiresReviewBeforeReload()).toBe(false);
    expect(view.hasBlockedContinuationMatch()).toBe(false);
    expect(view.reloadAnchorRef()).toBe('handoff-coverage');
    expect(view.reviewMissingEvidence()).toEqual(['handoff_review coordination']);
  });

  it('keeps package view snapshots isolated from source and read mutation', () => {
    const source = handoffPackage({
      context: {
        initial: [],
        private: [],
        reusable: [
          {
            id: 'reuse-1',
            kind: 'workspace_file',
            label: 'Reusable context',
            source: 'session_store',
            freshness: 'fresh',
            propagation: 'reusable',
            reason: 'still relevant',
          },
        ],
        synthesisOnly: [],
        neverPropagate: [],
      },
    });
    const view = HandoffEvidencePackageView.from(source);

    (source.context?.reusable as HandoffContextRefMutableFixture[] | undefined)?.push({
      id: 'source-mutated',
      kind: 'workspace_file',
      label: 'Source mutated',
      source: 'session_store',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutated',
    });
    const snapshot = view.snapshot;
    (snapshot.context?.reusable as HandoffContextRefMutableFixture[] | undefined)?.push({
      id: 'snapshot-mutated',
      kind: 'workspace_file',
      label: 'Snapshot mutated',
      source: 'session_store',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'mutated',
    });

    expect(view.reusableRefIds()).toEqual(['reuse-1']);
    expect(view.snapshot.context?.reusable.map(ref => ref.id)).toEqual(['reuse-1']);
  });
});

type HandoffContextRefMutableFixture = NonNullable<
  ReturnType<typeof handoffPackage>['context']
>['reusable'][number];

type HandoffReloadRequestMutableFixture = Omit<
  HandoffReloadRequest,
  'missingEvidence' | 'reloadPlan'
> & {
  missingEvidence: string[];
  reloadPlan: Omit<
    HandoffReloadRequest['reloadPlan'],
    'requiredContextKinds' | 'includeRefs' | 'excludeRefs'
  > & {
    requiredContextKinds: Array<HandoffReloadRequest['reloadPlan']['requiredContextKinds'][number]>;
    includeRefs: string[];
    excludeRefs: string[];
  };
};

type HandoffEvidenceReloadAssessmentMutableSnapshot = ReturnType<
  HandoffEvidenceReloadAssessment['snapshot']
> & {
  missingEvidence: string[];
};

describe('HandoffEvidenceTraceSet', () => {
  it('keeps trace facts isolated from source mutation', () => {
    const source = [
      {
        type: 'continuation_loaded',
        status: 'success',
        summary: 'loaded',
        detail: {
          refs: ['cont-1'],
        },
      },
    ];
    const traces = HandoffEvidenceTraceSet.from(source);

    source[0].type = 'mutated';
    source[0].status = 'failed';
    source[0].detail.refs.push('source-mutated');

    expect(traces.has('continuation_loaded')).toBe(true);
    expect(traces.hasSuccessful('continuation_loaded')).toBe(true);
    expect(traces.has('mutated')).toBe(false);
  });
});

describe('HandoffEvidenceGateOutcome', () => {
  it('describes reload request assessment as reusable gate material', () => {
    const reloadRequests = [
      {
        id: 'reload-warning',
        runId: 'run-1',
        severity: 'warning',
        reason: 'verification_missing',
        summary: 'verification trace missing',
        missingEvidence: ['verification trace'],
        reloadPlan: {
          requiredContextKinds: ['tool_result'],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: false,
          requireOperatorReview: false,
        },
        status: 'open',
        createdAt: '2026-06-30T00:00:00.000Z',
      },
      {
        id: 'reload-blocking',
        runId: 'run-1',
        severity: 'blocking',
        reason: 'missing_evidence',
        summary: 'handoff package missing',
        missingEvidence: ['verification trace', 'handoff_package_created trace'],
        reloadPlan: {
          requiredContextKinds: ['handoff_document'],
          includeRefs: ['handoff-1'],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-06-30T00:00:00.000Z',
      },
    ] satisfies HandoffReloadRequestMutableFixture[];
    const assessment = HandoffEvidenceReloadAssessment.from(reloadRequests);

    reloadRequests[0].missingEvidence = ['source-mutated'];
    const snapshot = assessment.snapshot() as HandoffEvidenceReloadAssessmentMutableSnapshot;
    snapshot.missingEvidence.push('snapshot-mutated');

    expect(assessment.status()).toBe('failed');
    expect(assessment.recommendedAction()).toBe('open_handoff_review');
    expect(assessment.blockingRequestCount()).toBe(1);
    expect(assessment.warningRequestCount()).toBe(1);
    expect(assessment.missingEvidence()).toEqual([
      'verification trace',
      'handoff_package_created trace',
    ]);
  });

  it('projects evaluator results through a reusable outcome value object', () => {
    const rules = [...createDefaultHandoffEvidenceRules()];
    const evaluator = new HandoffEvidenceGateEvaluator(
      rules,
      new HandoffReloadRequestMaterializer(),
    );
    rules.length = 0;

    const outcome = evaluator.outcome({
      runId: 'run-1',
      handoffPackage: handoffPackage(),
      traces: [],
      now: '2026-06-30T00:00:00.000Z',
    });

    expect(outcome.status()).toBe('failed');
    expect(outcome.passed()).toBe(false);
    expect(outcome.requiresContextReload()).toBe(false);
    expect(outcome.requiresHandoffReview()).toBe(true);
    expect(outcome.recommendedAction()).toBe('open_handoff_review');
    expect(outcome.missingEvidence()).toEqual(
      expect.arrayContaining([
        'continuation_loaded trace',
        'verification trace',
        'missing latest runtime trace',
        'fresh continuation state',
        'latest handoff package',
      ]),
    );

    const report = outcome.report();
    expect(report.status).toBe('failed');
    expect(report.recommendedAction).toBe('open_handoff_review');
    expect(report.reloadRequests.length).toBeGreaterThan(0);
    expect(
      evaluator.evaluate({
        runId: 'run-1',
        handoffPackage: handoffPackage(),
        traces: [],
        now: '2026-06-30T00:00:00.000Z',
      }),
    ).toEqual(report);
  });

  it('keeps evaluator rule set isolated from caller rule list mutation', () => {
    const rule: HandoffEvidenceRule = {
      id: 'custom_rule',
      evaluate() {
        return [
          {
            ruleId: 'custom_rule',
            reason: 'missing_evidence',
            severity: 'blocking',
            summary: 'Custom trace is missing.',
            missingEvidence: ['custom trace'],
            requiredContextKinds: ['runtime_trace'],
            includeRefs: ['custom-ref'],
          },
        ];
      },
    };
    const rules = [rule];
    const evaluator = new HandoffEvidenceGateEvaluator(
      rules,
      new HandoffReloadRequestMaterializer(),
    );
    rules.pop();

    const outcome = evaluator.outcome({
      runId: 'run-custom-rule',
      handoffPackage: handoffPackage(),
      traces: [],
      now: '2026-06-30T00:00:00.000Z',
    });

    expect(outcome.missingEvidence()).toContain('custom trace');
    expect(outcome.report().reloadRequests).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reason: 'missing_evidence',
          summary: 'Custom trace is missing.',
        }),
      ]),
    );
  });

  it('keeps outcome report collections isolated', () => {
    const evaluator = new HandoffEvidenceGateEvaluator(
      createDefaultHandoffEvidenceRules(),
      new HandoffReloadRequestMaterializer(),
    );
    const outcome = evaluator.outcome({
      runId: 'run-1',
      handoffPackage: handoffPackage(),
      traces: [],
      now: '2026-06-30T00:00:00.000Z',
    });
    const report = outcome.report();

    (report.missingEvidence as string[]).push('mutated');
    if (
      (report.reloadRequests as Array<(typeof report.reloadRequests)[number]>)[0]?.missingEvidence
    ) {
      (report.reloadRequests[0].missingEvidence as string[]).push('mutated');
    }
    (report.reloadRequests[0]?.reloadPlan.includeRefs as string[] | undefined)?.push('mutated');

    expect(outcome.missingEvidence()).not.toContain('mutated');
    expect(outcome.report().reloadRequests[0]?.missingEvidence).not.toContain('mutated');
    expect(outcome.report().reloadRequests[0]?.reloadPlan.includeRefs).not.toContain('mutated');
  });
});
