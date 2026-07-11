import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  A2AReviewerRuntimeExecutionBoundaryPolicy,
  A2AReviewerWorkerSchedulerPolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
  type A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
  type A2AReviewerWorkerSchedulerControlsSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerWorkerSchedulerPolicy', () => {
  it('produces proposal-only worker slots without starting reviewer execution', () => {
    const scheduler = new A2AReviewerWorkerSchedulerPolicy();
    const snapshot = scheduler.schedule({
      boundary: boundaryReady(),
      roles: reviewerRoles(),
      controls: schedulerControls(),
    });

    expect(scheduler.isWorkerExecutionStarted()).toBe(false);
    expect(snapshot).toMatchObject({
      decision: 'schedule_ready_report_only',
      runtimeBehavior: 'report_only',
      workerExecutionPermission: 'future_worker_proposal_only',
      publicSurfaceImpact: 'none',
      boundaryDecision: 'proposal_ready_report_only',
      stopReasons: [],
      boundaryGrantKinds: [],
      slots: [
        {
          slotId: 'reviewer_slot_1',
          roleId: 'business_flow_reviewer',
          batchIndex: 0,
          executionState: 'not_started',
          toolGrantKinds: [],
        },
        {
          slotId: 'reviewer_slot_2',
          roleId: 'module_owner_reviewer',
          batchIndex: 0,
          executionState: 'not_started',
          toolGrantKinds: [],
        },
        {
          slotId: 'reviewer_slot_3',
          roleId: 'runtime_policy_reviewer',
          batchIndex: 0,
          executionState: 'not_started',
          toolGrantKinds: [],
        },
      ],
    });
  });

  it('blocks scheduling when the boundary is not proposal ready', () => {
    const boundary = new A2AReviewerRuntimeExecutionBoundaryPolicy().evaluate({
      lifecycle: lifecycleReady(),
      controls: {
        ...boundaryControls(),
        requestedRuntimePermission: 'not_selected',
      },
    });

    const snapshot = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary,
      roles: reviewerRoles(),
      controls: schedulerControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_not_ready',
      workerExecutionPermission: 'not_selected',
      slots: [],
      stopReasons: [
        'boundary_not_ready:blocked_runtime_permission_not_selected',
        'boundary_stop:runtime_permission_not_selected:not_selected',
      ],
    });
  });

  it('blocks scheduling when worker execution is not selected', () => {
    const snapshot = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary: boundaryReady(),
      roles: reviewerRoles(),
      controls: {
        ...schedulerControls(),
        requestedWorkerExecution: 'not_selected',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_worker_permission_not_selected',
      workerExecutionPermission: 'not_selected',
      slots: [],
      stopReasons: ['worker_execution_not_selected:not_selected'],
    });
  });

  it('blocks schedules that exceed the worker cap', () => {
    const snapshot = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary: boundaryReady(),
      roles: reviewerRoles(),
      controls: {
        ...schedulerControls(),
        workerCap: 2,
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_worker_cap_exceeded',
      slots: [],
      stopReasons: ['worker_cap_exceeded:2'],
    });
  });

  it('blocks incomplete reviewer contracts before scheduling slots', () => {
    const snapshot = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary: boundaryReady(),
      roles: [
        {
          ...role('business_flow_reviewer'),
          expectedResponseContract: '',
        },
      ],
      controls: schedulerControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_missing_worker_contract',
      slots: [],
      stopReasons: ['worker_role_contract_incomplete'],
    });
  });

  it('blocks tool boundary conflicts instead of scheduling worker grants', () => {
    const snapshot = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary: boundaryReady(),
      roles: reviewerRoles(),
      controls: {
        ...schedulerControls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_conflict',
      workerExecutionPermission: 'not_selected',
      slots: [],
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'tool_boundary_conflict:tool',
        'tool_boundary_conflict:mcp',
      ],
    });
  });
});

function boundaryReady() {
  return new A2AReviewerRuntimeExecutionBoundaryPolicy().evaluate({
    lifecycle: lifecycleReady(),
    controls: boundaryControls(),
  });
}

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

function boundaryControls(): A2AReviewerRuntimeExecutionBoundaryControlsSnapshot {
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

function schedulerControls(): A2AReviewerWorkerSchedulerControlsSnapshot {
  return {
    workerCap: 3,
    maximumReviewRounds: 2,
    maximumRevisionCount: 1,
    aggregationRule: 'supervisor fan-in with one synthesis owner',
    synthesisOwner: 'aggregation_reviewer',
    rollbackMode: 'local_phase_execution',
    requestedWorkerExecution: 'future_worker_proposal',
    publicSurfaceImpact: 'none',
    allowedGrantKinds: [],
  };
}
