import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  A2AReviewerRuntimeExecutionBoundaryPolicy,
  A2AReviewerWorkerExecutionPreflightPolicy,
  A2AReviewerWorkerSchedulerPolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
  type A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
  type A2AReviewerWorkerExecutionPreflightControlsSnapshot,
  type A2AReviewerWorkerSchedulerControlsSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerWorkerExecutionPreflightPolicy', () => {
  it('records preflight readiness without starting runtime worker execution', () => {
    const policy = new A2AReviewerWorkerExecutionPreflightPolicy();
    const snapshot = policy.evaluate({
      scheduler: schedulerReady(),
      controls: preflightControls(),
    });

    expect(policy.isRuntimeWorkerExecutionStarted()).toBe(false);
    expect(snapshot).toMatchObject({
      decision: 'preflight_ready_report_only',
      runtimeBehavior: 'report_only',
      executionPermission: 'future_driver_proposal_only',
      publicSurfaceImpact: 'none',
      schedulerDecision: 'schedule_ready_report_only',
      slotCount: 3,
      stopReasons: [],
      boundaryGrantKinds: [],
      source: 'worker_execution_preflight_policy',
    });
  });

  it('blocks preflight when the scheduler is not ready', () => {
    const scheduler = new A2AReviewerWorkerSchedulerPolicy().schedule({
      boundary: boundaryReady(),
      roles: reviewerRoles(),
      controls: {
        ...schedulerControls(),
        requestedWorkerExecution: 'not_selected',
      },
    });

    const snapshot = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler,
      controls: preflightControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_scheduler_not_ready',
      executionPermission: 'not_selected',
      slotCount: 0,
      stopReasons: [
        'scheduler_not_ready:blocked_worker_permission_not_selected',
        'scheduler_stop:worker_execution_not_selected:not_selected',
      ],
    });
  });

  it('blocks preflight when a future driver proposal is not selected', () => {
    const snapshot = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler: schedulerReady(),
      controls: {
        ...preflightControls(),
        requestedExecution: 'not_selected',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_driver_not_selected',
      executionPermission: 'not_selected',
      stopReasons: ['driver_execution_not_selected:not_selected'],
    });
  });

  it('blocks preflight when required execution controls are missing', () => {
    const snapshot = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler: schedulerReady(),
      controls: {
        ...preflightControls(),
        executionRoot: '',
        toolBoundary: '',
        rollbackOwner: '',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_missing_preflight_control',
      executionPermission: 'not_selected',
      stopReasons: [
        'execution_root_missing',
        'tool_boundary_missing',
        'rollback_owner_missing',
      ],
    });
  });

  it('blocks preflight when a public contract gate is required', () => {
    const snapshot = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler: schedulerReady(),
      controls: {
        ...preflightControls(),
        publicSurfaceImpact: 'public_contract_gate_required',
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_public_surface',
      executionPermission: 'not_selected',
      publicSurfaceImpact: 'none',
      stopReasons: ['public_surface_not_allowed:public_contract_gate_required'],
    });
  });

  it('blocks grant boundary conflicts before any driver can run', () => {
    const snapshot = new A2AReviewerWorkerExecutionPreflightPolicy().evaluate({
      scheduler: schedulerReady(),
      controls: {
        ...preflightControls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp', 'hook'],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_conflict',
      executionPermission: 'not_selected',
      boundaryGrantKinds: ['tool', 'mcp', 'hook'],
      stopReasons: [
        'execution_boundary_conflict:tool',
        'execution_boundary_conflict:mcp',
        'execution_boundary_conflict:hook',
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
