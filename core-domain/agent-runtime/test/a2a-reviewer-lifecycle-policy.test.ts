import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerLifecyclePolicy', () => {
  it('keeps incomplete reviewer collaboration in local phase execution', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: [],
      evidenceRefs: [],
      controls: {
        ...controls(),
        workerCap: 0,
      },
    });

    expect(plan.mode()).toBe('local_phase_execution');
    expect(plan.decision()).toBe('blocked_missing_controls');
    expect(plan.isRuntimeExecutionAllowed()).toBe(false);
    expect(plan.toSnapshot()).toMatchObject({
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
      stopReasons: expect.arrayContaining([
        'reviewer_roles_missing',
        'evidence_refs_missing',
        'worker_cap_missing',
      ]),
      boundaryGrantKinds: [],
    });
  });

  it('marks complete controls as hardening-ready report-only without runtime execution', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: reviewerRoles(),
      evidenceRefs: ['resources/plan/harness/harness-loop-phase-module-current-state.md'],
      controls: controls(),
    });

    expect(plan.mode()).toBe('hardening_ready_report_only');
    expect(plan.decision()).toBe('hardening_ready_report_only');
    expect(plan.isRuntimeExecutionAllowed()).toBe(false);
    expect(plan.toSnapshot()).toMatchObject({
      roleCount: 3,
      rejectedReasons: [],
      stopReasons: [],
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
      controls: {
        rollbackMode: 'local_phase_execution',
        allowedGrantKinds: [],
      },
    });
  });

  it('stops repeated unchanged decision fingerprints with problem and root-cause evidence', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: reviewerRoles(),
      evidenceRefs: ['tmp/harness/next-action-current.json'],
      controls: controls(),
      fingerprint: {
        currentFingerprint: '1caf870779853769',
        unchangedCount: 3,
      },
    });

    expect(plan.mode()).toBe('local_phase_execution');
    expect(plan.decision()).toBe('stopped_repeated_fingerprint');
    expect(plan.toSnapshot()).toMatchObject({
      stopReasons: ['unchanged_decision_fingerprint_limit_reached'],
      problem: 'local_phase_execution repeated unchanged plan-loop decisions',
      rootCause: 'composed harness packets returned to broad discovery instead of a bounded target or scenario',
    });
  });

  it('stops when reviewer roles exceed the worker cap or review rounds exceed budget', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: reviewerRoles(),
      evidenceRefs: ['resources/plan/harness/a2a-plan-loop-composition-lifecycle-hardening-proposal.md'],
      controls: {
        ...controls(),
        workerCap: 2,
      },
      reviewRound: 3,
    });

    expect(plan.mode()).toBe('local_phase_execution');
    expect(plan.decision()).toBe('stopped_budget_exhausted');
    expect(plan.toSnapshot().stopReasons).toEqual([
      'worker_cap_exceeded',
      'maximum_review_rounds_exceeded',
    ]);
  });

  it('escalates reviewer disagreement instead of synthesizing hidden memory', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: reviewerRoles(),
      evidenceRefs: ['resources/plan/harness/a2a-runtime-lifecycle-hardening-evidence-task.md'],
      controls: controls(),
      reviewerDisagreements: ['owner/runtime-impact mismatch'],
    });

    expect(plan.mode()).toBe('local_phase_execution');
    expect(plan.decision()).toBe('stopped_disagreement');
    expect(plan.toSnapshot().stopReasons).toEqual([
      'reviewer_disagreement:owner/runtime-impact mismatch',
    ]);
  });

  it('preserves the tool boundary by stopping on any requested grant kind', () => {
    const plan = new A2AReviewerLifecyclePolicy().evaluate({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      roles: reviewerRoles(),
      evidenceRefs: ['resources/plan/harness/a2a-runtime-behavior-hardening-follow-up.md'],
      controls: {
        ...controls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    });

    expect(plan.mode()).toBe('local_phase_execution');
    expect(plan.decision()).toBe('stopped_boundary_conflict');
    expect(plan.isRuntimeExecutionAllowed()).toBe(false);
    expect(plan.toSnapshot()).toMatchObject({
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'tool_boundary_conflict:tool',
        'tool_boundary_conflict:mcp',
      ],
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
    });
  });
});

function reviewerRoles(): readonly A2AReviewerLifecycleRoleContractSnapshot[] {
  return [
    role('business_flow_reviewer'),
    role('module_owner_reviewer'),
    role('runtime_policy_reviewer'),
  ];
}

function role(roleId: string): A2AReviewerLifecycleRoleContractSnapshot {
  return {
    roleId,
    purpose: `${roleId} reviews bounded plan-loop evidence.`,
    evidenceRefs: ['resources/plan/harness/harness-loop-phase-module-current-state.md'],
    expectedResponseContract: 'structured finding report only',
    timeoutBehavior: 'return unresolved finding before budget is exceeded',
  };
}

function controls(): A2AReviewerLifecycleControlsSnapshot {
  return {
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
  };
}
