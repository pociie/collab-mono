import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  A2AReviewerRuntimeExecutionBoundaryPolicy,
  A2AReviewerWorkerExecutionDriver,
  A2AReviewerWorkerExecutionPreflightPolicy,
  A2AReviewerWorkerSchedulerPolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
  type A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
  type A2AReviewerWorkerExecutionDriverControlsSnapshot,
  type A2AReviewerWorkerExecutionPreflightControlsSnapshot,
  type A2AReviewerWorkerSchedulerControlsSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerWorkerExecutionDriver', () => {
  it('executes bounded local reviewer worker records after preflight readiness', () => {
    const driver = new A2AReviewerWorkerExecutionDriver();
    const scheduler = schedulerReady();
    const snapshot = driver.execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: driverControls(),
    });

    expect(driver.startsExternalInvocation()).toBe(false);
    expect(snapshot).toMatchObject({
      decision: 'executed_bounded_local',
      runtimeBehavior: 'driver_behavior',
      publicSurfaceImpact: 'none',
      preflightDecision: 'preflight_ready_report_only',
      schedulerDecision: 'schedule_ready_report_only',
      rollbackMode: 'local_phase_execution',
      stopReasons: [],
      boundaryGrantKinds: [],
      aggregation: {
        rule: 'supervisor fan-in with one synthesis owner',
        owner: 'aggregation_reviewer',
        completedWorkerCount: 3,
        state: 'ready_for_synthesis',
      },
    });
    expect(snapshot.workerRecords).toHaveLength(3);
    expect(snapshot.workerRecords).toEqual(expect.arrayContaining([
      {
        workerId: 'reviewer_worker_1',
        slotId: 'reviewer_slot_1',
        roleId: 'business_flow_reviewer',
        executionState: 'completed',
        outputKind: 'local_review_state_record',
        modelInvocation: 'not_called',
        toolInvocation: 'not_called',
        mcpInvocation: 'not_called',
        hookInvocation: 'not_loaded',
        publicPayload: 'not_exposed',
        grantKinds: [],
      },
    ]));
  });

  it('blocks driver execution when preflight is not ready', () => {
    const scheduler = schedulerReady();
    const preflight = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler,
      controls: {
        ...preflightControls(),
        requestedExecution: 'not_selected',
      },
    });

    const snapshot = new A2AReviewerWorkerExecutionDriver().execute({
      preflight,
      scheduler,
      controls: driverControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_preflight_not_ready',
      workerRecords: [],
      aggregation: {
        completedWorkerCount: 0,
        state: 'not_started',
      },
      stopReasons: [
        'preflight_not_ready:blocked_driver_not_selected',
        'scheduler_not_ready:schedule_ready_report_only',
        'preflight_stop:driver_execution_not_selected:not_selected',
      ],
    });
  });

  it('blocks driver execution when required driver controls are missing', () => {
    const scheduler = schedulerReady();
    const snapshot = new A2AReviewerWorkerExecutionDriver().execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: {
        ...driverControls(),
        executionRoot: '',
        driverId: '',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_missing_driver_control',
      workerRecords: [],
      stopReasons: [
        'execution_root_missing',
        'driver_id_missing',
      ],
    });
  });

  it('blocks driver execution when worker budget is exceeded', () => {
    const scheduler = schedulerReady();
    const snapshot = new A2AReviewerWorkerExecutionDriver().execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: {
        ...driverControls(),
        workerBudget: 2,
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_worker_budget_exceeded',
      workerRecords: [],
      stopReasons: ['worker_budget_exceeded:2'],
    });
  });

  it('blocks driver execution when invocation policy or public surface is widened', () => {
    const scheduler = schedulerReady();
    const snapshot = new A2AReviewerWorkerExecutionDriver().execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: ({
        ...driverControls(),
        modelInvocation: 'enabled',
      } as unknown) as A2AReviewerWorkerExecutionDriverControlsSnapshot,
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_invocation_policy_conflict',
      workerRecords: [],
      stopReasons: [
        'model_invocation:enabled',
        'tool_invocation:disabled',
        'mcp_invocation:disabled',
        'hook_invocation:disabled',
        'public_surface:none',
      ],
    });
  });

  it('blocks driver execution when grant boundary conflicts are present', () => {
    const scheduler = schedulerReady();
    const snapshot = new A2AReviewerWorkerExecutionDriver().execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: {
        ...driverControls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_conflict',
      workerRecords: [],
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'driver_boundary_conflict:tool',
        'driver_boundary_conflict:mcp',
      ],
    });
  });
});

function schedulerReady() {
  return new A2AReviewerWorkerSchedulerPolicy().schedule({
    boundary: boundaryReady(),
    roles: reviewerRoles(),
    controls: schedulerControls(),
  });
}

function preflightReady(scheduler: ReturnType<A2AReviewerWorkerSchedulerPolicy['schedule']>) {
  return new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
    scheduler,
    controls: preflightControls(),
  });
}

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

function preflightControls(): A2AReviewerWorkerExecutionPreflightControlsSnapshot {
  return {
    executionRoot: 'A2AReviewerWorkerExecutionPreflight',
    driverBoundary: 'future driver proposal required; no runtime driver selected here',
    modelBoundary: 'no model calls from preflight output',
    toolBoundary: 'no tool grants or tool calls from preflight output',
    mcpBoundary: 'no MCP calls from preflight output',
    hookBoundary: 'no hook loading from preflight output',
    rollbackOwner: 'agent-runtime',
    requestedExecution: 'future_driver_proposal',
    publicSurfaceImpact: 'none',
    allowedGrantKinds: [],
  };
}

function driverControls(): A2AReviewerWorkerExecutionDriverControlsSnapshot {
  return {
    executionRoot: 'A2AReviewerWorkerExecutionDriver',
    driverId: 'bounded_local_reviewer_driver',
    workerBudget: 3,
    aggregationRule: 'supervisor fan-in with one synthesis owner',
    aggregationOwner: 'aggregation_reviewer',
    rollbackMode: 'local_phase_execution',
    modelInvocation: 'disabled',
    toolInvocation: 'disabled',
    mcpInvocation: 'disabled',
    hookInvocation: 'disabled',
    publicSurfaceImpact: 'none',
    allowedGrantKinds: [],
  };
}
