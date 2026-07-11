import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  A2AReviewerRuntimeExecutionBoundaryPolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
  type A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerRuntimeExecutionBoundaryPolicy', () => {
  it('keeps runtime reviewer execution blocked when permission is not selected', () => {
    const boundary = new A2AReviewerRuntimeExecutionBoundaryPolicy();
    const snapshot = boundary.evaluate({
      lifecycle: lifecycleReady(),
      controls: {
        ...executionControls(),
        requestedRuntimePermission: 'not_selected',
      },
    });

    expect(boundary.isRuntimeExecutionAllowed()).toBe(false);
    expect(snapshot).toMatchObject({
      decision: 'blocked_runtime_permission_not_selected',
      runtimeBehavior: 'report_only',
      runtimeExecutionPermission: 'not_selected',
      publicSurfaceImpact: 'none',
      stopReasons: ['runtime_permission_not_selected:not_selected'],
      boundaryGrantKinds: [],
      source: 'runtime_execution_boundary_policy',
    });
  });

  it('marks a future execution proposal as ready without allowing runtime execution', () => {
    const boundary = new A2AReviewerRuntimeExecutionBoundaryPolicy();
    const snapshot = boundary.evaluate({
      lifecycle: lifecycleReady(),
      controls: executionControls(),
    });

    expect(boundary.isRuntimeExecutionAllowed()).toBe(false);
    expect(snapshot).toMatchObject({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      decision: 'proposal_ready_report_only',
      runtimeBehavior: 'report_only',
      runtimeExecutionPermission: 'future_proposal_only',
      publicSurfaceImpact: 'none',
      lifecycleDecision: 'hardening_ready_report_only',
      lifecycleMode: 'hardening_ready_report_only',
      stopReasons: [],
      boundaryGrantKinds: [],
    });
  });

  it('blocks the proposal boundary when lifecycle hardening is not ready', () => {
    const snapshot = new A2AReviewerRuntimeExecutionBoundaryPolicy().evaluate({
      lifecycle: new A2AReviewerLifecyclePolicy().evaluate({
        scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
        roles: reviewerRoles(),
        evidenceRefs: ['tmp/harness/next-action-current.json'],
        controls: lifecycleControls(),
        fingerprint: {
          currentFingerprint: '1caf870779853769',
          unchangedCount: 3,
        },
      }).toSnapshot(),
      controls: executionControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_lifecycle_not_ready',
      runtimeExecutionPermission: 'not_selected',
      lifecycleDecision: 'stopped_repeated_fingerprint',
      lifecycleMode: 'local_phase_execution',
      stopReasons: [
        'lifecycle_not_ready:stopped_repeated_fingerprint',
        'lifecycle_stop:unchanged_decision_fingerprint_limit_reached',
      ],
    });
  });

  it('blocks boundary conflicts instead of widening tool grants', () => {
    const snapshot = new A2AReviewerRuntimeExecutionBoundaryPolicy().evaluate({
      lifecycle: lifecycleReady(),
      controls: {
        ...executionControls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_conflict',
      runtimeBehavior: 'report_only',
      runtimeExecutionPermission: 'not_selected',
      publicSurfaceImpact: 'none',
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'tool_boundary_conflict:tool',
        'tool_boundary_conflict:mcp',
      ],
    });
  });

  it('requires concrete execution boundary controls before proposal readiness', () => {
    const snapshot = new A2AReviewerRuntimeExecutionBoundaryPolicy().evaluate({
      lifecycle: lifecycleReady(),
      controls: {
        ...executionControls(),
        lifecycleRoot: '',
        rollbackOwner: '',
        stopCondition: '',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_missing_execution_controls',
      runtimeExecutionPermission: 'not_selected',
      stopReasons: [
        'lifecycle_root_missing',
        'rollback_owner_missing',
        'stop_condition_missing',
      ],
    });
  });
});

function lifecycleReady() {
  return new A2AReviewerLifecyclePolicy().evaluate({
    scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
    roles: reviewerRoles(),
    evidenceRefs: ['resources/plan/harness/a2a-plan-loop-composition-lifecycle-hardening-proposal.md'],
    controls: lifecycleControls(),
  }).toSnapshot();
}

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

function lifecycleControls(): A2AReviewerLifecycleControlsSnapshot {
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

function executionControls(): A2AReviewerRuntimeExecutionBoundaryControlsSnapshot {
  return {
    lifecycleRoot: 'A2AReviewerLifecyclePlan',
    executionCoordinator: 'A2AReviewerRuntimeExecutionBoundaryPolicy',
    rollbackOwner: 'agent-runtime',
    stopCondition: 'stop on unchanged decision-state fingerprint count 3, budget exhaustion, disagreement, or boundary conflict',
    aggregationRule: 'supervisor fan-in with one synthesis owner',
    toolBoundary: 'preserve existing tool/MCP/skill/hook grants; no widening',
    requestedRuntimePermission: 'future_execution_proposal',
    allowedGrantKinds: [],
  };
}
