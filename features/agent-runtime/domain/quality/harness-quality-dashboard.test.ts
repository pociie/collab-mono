import { describe, expect, it } from 'vitest';
import {
  HarnessDashboard,
  HarnessDashboardImprovementRecording,
  HarnessDashboardImprovementRollback,
  HarnessDashboardImprovementSelection,
  HarnessDashboardRecentImprovements,
  HarnessDashboardRecentImprovementLimit,
  focusedModule,
  HarnessDashboardState,
  hasUrgentSignals,
  improvementRecorded,
  type AppliedImprovement,
  type HarnessQualityDashboard,
  type ImprovementProposal,
  type WorkflowQualityProfile,
} from './index.js';
import {
  flowDeclared,
} from '../workflow-declaration/index.js';

function dashboard(): HarnessQualityDashboard {
  return {
    id: 'dashboard-1',
    heatmap: {
      computedAt: new Date('2026-01-01T00:00:00.000Z'),
      hottestModule: 'WORKFLOW',
      modules: [],
      criticalSignals: [],
    },
    recentImprovements: [],
    pendingProposals: [],
    urgentSignals: [{
      metricId: 'workflow.low_confidence_ratio',
      gate: 'Harness Behavior',
      currentValue: 0.4,
      threshold: '>= 0.3',
      status: 'warn',
      trend: 'degrading',
      observationCount: 4,
    }],
    lastAssessedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

describe('HarnessDashboardState', () => {
  it('describes urgent signal and focus state as a reusable value object', () => {
    const state = HarnessDashboardState.from(dashboard());

    expect(state.hasUrgentSignals()).toBe(true);
    expect(state.urgentSignalCount()).toBe(1);
    expect(state.focusedModule()).toBe('WORKFLOW');
    expect(state.snapshot()).toEqual({
      hasUrgentSignals: true,
      urgentSignalCount: 1,
      focusedModule: 'WORKFLOW',
    });
    expect(hasUrgentSignals(dashboard())).toBe(true);
    expect(focusedModule(dashboard())).toBe('WORKFLOW');
  });

  it('owns applied improvement selection and recent improvement recording', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-1',
      signalIds: ['workflow.low_confidence_ratio'],
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'on output',
        suggested: 'approval_required',
        rationale: 'Require approval.',
      },
      confidence: 90,
      status: 'pending',
    };
    const applied: AppliedImprovement = {
      id: 'applied-1',
      proposalId: 'proposal-1',
      appliedAt: new Date('2026-01-02T00:00:00.000Z'),
      autoApplied: false,
      target: proposal.target,
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: '[flow-1] spec.trigger: on output -> approval_required',
      rollbackSnapshot: {},
    };
    const root = HarnessDashboard.rehydrate({
      ...dashboard(),
      pendingProposals: [proposal],
    });

    root.recordImprovement(applied);

    const selection = root.appliedImprovementSelection('applied-1');
    expect(selection.containsAppliedImprovement()).toBe(true);
    expect(selection.snapshot()).toMatchObject({
      dashboardId: 'dashboard-1',
      appliedImprovementId: 'applied-1',
      containsAppliedImprovement: true,
    });

    selection.record().signalIds.push('workflow.needs_review_ratio');
    const selectionSnapshot = selection.snapshot();
    selectionSnapshot.record?.signalIds.push('workflow.needs_review_ratio');

    expect(selection.record().signalIds).toEqual(['workflow.low_confidence_ratio']);
    expect(root.appliedImprovementSelection('missing').containsAppliedImprovement()).toBe(false);
    const history = root.improvementHistory();
    expect(history.isEmpty()).toBe(false);
    expect(history.records()[0]?.id).toBe('applied-1');

    history.records()[0]?.signalIds.push('workflow.needs_review_ratio');
    const historySnapshot = history.snapshot();
    historySnapshot.records[0]?.signalIds.push('workflow.needs_review_ratio');

    expect(history.records()[0]?.signalIds).toEqual(['workflow.low_confidence_ratio']);
    expect(root.snapshot().pendingProposals).toEqual([]);
    expect(root.snapshot().recentImprovements[0]?.signalIds).toEqual(['workflow.low_confidence_ratio']);
    expect(improvementRecorded({ ...dashboard(), pendingProposals: [proposal] }, applied).pendingProposals).toEqual([]);
  });

  it('normalizes optional dashboard applied improvement selection', () => {
    const applied: AppliedImprovement = {
      id: 'applied-optional',
      proposalId: 'proposal-optional',
      appliedAt: new Date('2026-01-02T00:00:00.000Z'),
      autoApplied: false,
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'on output',
        suggested: 'approval_required',
        rationale: 'Require approval.',
      },
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: 'Applied improvement.',
      rollbackSnapshot: {},
    };
    const missing = HarnessDashboardImprovementSelection.fromDashboard({
      appliedImprovementId: 'applied-optional',
    });
    const selected = HarnessDashboardImprovementSelection.fromDashboard({
      appliedImprovementId: 'applied-optional',
      dashboard: {
        ...dashboard(),
        recentImprovements: [applied],
      },
    });

    expect(missing.containsAppliedImprovement()).toBe(false);
    expect(missing.snapshot()).toEqual({
      dashboardId: 'dashboard-unavailable',
      appliedImprovementId: 'applied-optional',
      containsAppliedImprovement: false,
      record: undefined,
    });
    expect(selected.containsAppliedImprovement()).toBe(true);
    expect(selected.record()).toMatchObject({
      id: 'applied-optional',
      proposalId: 'proposal-optional',
    });
  });

  it('settles applied improvement rollback from dashboard selection material', () => {
    const profile: WorkflowQualityProfile = {
      id: 'quality-1',
      declarationId: 'flow-1',
      observations: [],
      signals: [],
      gates: [],
      proposals: [{
        id: 'proposal-rollback',
        signalIds: ['workflow.low_confidence_ratio'],
        target: {
          kind: 'workflow_spec',
          declarationId: 'flow-1',
          field: 'trigger',
          current: 'on output',
          suggested: 'approval_required',
          rationale: 'Require approval.',
        },
        confidence: 90,
        status: 'accepted',
      }],
    };
    const applied: AppliedImprovement = {
      id: 'applied-rollback',
      proposalId: 'proposal-rollback',
      appliedAt: new Date('2026-01-02T00:00:00.000Z'),
      autoApplied: false,
      target: profile.proposals[0]!.target,
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: 'Applied improvement.',
      rollbackSnapshot: {
        declarationSnapshot: flowDeclared('flow-1', 'agent-a', 'agent-b', {
          trigger: 'approval_required',
          content: 'Review handoff context.',
          reviewGate: 'consensus',
          conflictRule: 'request_revision',
        }),
      },
    };
    const selected = HarnessDashboardImprovementSelection.fromDashboard({
      appliedImprovementId: 'applied-rollback',
      dashboard: {
        ...dashboard(),
        recentImprovements: [applied],
      },
    });
    const missing = HarnessDashboardImprovementSelection.fromDashboard({
      appliedImprovementId: 'missing',
      dashboard: {
        ...dashboard(),
        recentImprovements: [applied],
      },
    });

    const rollback = HarnessDashboardImprovementRollback.fromSelection({
      selection: selected,
      profiles: [profile],
    });
    const emptyRollback = missing.rollbackRestoration({
      profiles: [profile],
    });

    expect(rollback.rolledBack()).toBe(true);
    expect(rollback.workflowDeclarationRestorations()).toMatchObject([{
      id: 'flow-1',
      handoff: {
        trigger: 'approval_required',
      },
    }]);
    expect(rollback.qualityProfileRestorations()[0]?.proposals[0]?.status).toBe('rejected');
    expect(rollback.snapshot()).toMatchObject({
      rolledBack: true,
      restoration: {
        declarationSnapshot: {
          id: 'flow-1',
        },
        updatedProfile: {
          id: 'quality-1',
        },
      },
    });

    expect(emptyRollback.rolledBack()).toBe(false);
    expect(emptyRollback.workflowDeclarationRestorations()).toEqual([]);
    expect(emptyRollback.qualityProfileRestorations()).toEqual([]);
    expect(emptyRollback.snapshot()).toEqual({
      rolledBack: false,
      restoration: {},
    });
  });

  it('normalizes optional dashboard improvement recording', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-recording',
      signalIds: ['workflow.low_confidence_ratio'],
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'on output',
        suggested: 'approval_required',
        rationale: 'Require approval.',
      },
      confidence: 90,
      status: 'pending',
    };
    const applied: AppliedImprovement = {
      id: 'applied-recording',
      proposalId: 'proposal-recording',
      appliedAt: new Date('2026-01-02T00:00:00.000Z'),
      autoApplied: false,
      target: proposal.target,
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: 'Applied improvement.',
      rollbackSnapshot: {},
    };
    const missing = HarnessDashboardImprovementRecording.fromDashboard({
      appliedImprovement: applied,
    });
    const recorded = HarnessDashboardImprovementRecording.fromDashboard({
      dashboard: {
        ...dashboard(),
        pendingProposals: [proposal],
      },
      appliedImprovement: applied,
    });

    expect(missing.hasDashboardUpdate()).toBe(false);
    expect(missing.dashboardUpdates()).toEqual([]);
    expect(recorded.hasDashboardUpdate()).toBe(true);
    expect(recorded.dashboardUpdates()).toMatchObject([{
      id: 'dashboard-1',
      pendingProposals: [],
      recentImprovements: [{
        id: 'applied-recording',
        proposalId: 'proposal-recording',
      }],
    }]);

    recorded.dashboardUpdates()[0]?.recentImprovements[0]?.signalIds.push('workflow.needs_review_ratio');
    expect(recorded.dashboardUpdates()[0]?.recentImprovements[0]?.signalIds).toEqual([
      'workflow.low_confidence_ratio',
    ]);
  });

  it('normalizes missing improvement history as empty recent improvements', () => {
    expect(HarnessDashboardRecentImprovements.fromHistory().isEmpty()).toBe(true);
    expect(HarnessDashboardRecentImprovements.fromHistory().records()).toEqual([]);
    expect(HarnessDashboardRecentImprovements.fromDashboard().isEmpty()).toBe(true);
    expect(HarnessDashboardRecentImprovements.fromDashboard().records()).toEqual([]);

    const applied: AppliedImprovement = {
      id: 'applied-1',
      proposalId: 'proposal-1',
      appliedAt: new Date('2026-01-02T00:00:00.000Z'),
      autoApplied: true,
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'on output',
        suggested: 'approval_required',
        rationale: 'Require approval.',
      },
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: 'Applied improvement.',
      rollbackSnapshot: {},
    };
    const root = HarnessDashboard.rehydrate({
      ...dashboard(),
      recentImprovements: [applied],
    });
    const recent = HarnessDashboardRecentImprovements.fromHistory(root.improvementHistory());
    const recentFromDashboard = HarnessDashboardRecentImprovements.fromDashboard(root.snapshot());
    const firstRead = recent.records();
    firstRead[0]?.signalIds.push('workflow.needs_review_ratio');
    const dashboardRead = recentFromDashboard.records();
    dashboardRead[0]?.signalIds.push('workflow.context_budget_warning_rate');

    expect(recent.records()[0]?.signalIds).toEqual(['workflow.low_confidence_ratio']);
    expect(recentFromDashboard.records()[0]?.signalIds).toEqual(['workflow.low_confidence_ratio']);
  });

  it('keeps recent improvement history within the dashboard limit material', () => {
    const limit = HarnessDashboardRecentImprovementLimit.from(2.8);
    const applied = (index: number): AppliedImprovement => ({
      id: `applied-${index}`,
      proposalId: `proposal-${index}`,
      appliedAt: new Date(`2026-01-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`),
      autoApplied: true,
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'on output',
        suggested: 'approval_required',
        rationale: 'Require approval.',
      },
      signalIds: ['workflow.low_confidence_ratio'],
      changeDescription: `Applied improvement ${index}.`,
      rollbackSnapshot: {},
    });

    expect(HarnessDashboardRecentImprovementLimit.defaults().recordCount()).toBe(50);
    expect(limit.recordCount()).toBe(2);
    expect(HarnessDashboardRecentImprovementLimit.from(-1).recordCount()).toBe(0);
    expect(HarnessDashboardRecentImprovementLimit.from(Number.NaN).recordCount()).toBe(50);
    expect(limit.limitToRecent([applied(1), applied(2), applied(3)]).map(record => record.id))
      .toEqual(['applied-1', 'applied-2']);

    const root = HarnessDashboard.rehydrate({
      ...dashboard(),
      recentImprovements: Array.from({ length: 50 }, (_, index) => applied(index)),
    });
    root.recordImprovement(applied(99));

    expect(root.snapshot().recentImprovements).toHaveLength(50);
    expect(root.snapshot().recentImprovements[0]?.id).toBe('applied-99');
    expect(root.snapshot().recentImprovements.at(-1)?.id).toBe('applied-48');
  });
});
