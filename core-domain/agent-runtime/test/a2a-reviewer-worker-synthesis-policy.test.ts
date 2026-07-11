import { describe, expect, it } from 'vitest';
import {
  A2AReviewerLifecyclePolicy,
  A2AReviewerRuntimeExecutionBoundaryPolicy,
  A2AReviewerWorkerExecutionDriver,
  A2AReviewerWorkerExecutionPreflightPolicy,
  A2AReviewerWorkerSchedulerPolicy,
  A2AReviewerWorkerSynthesisPolicy,
  type A2AReviewerLifecycleControlsSnapshot,
  type A2AReviewerLifecycleRoleContractSnapshot,
  type A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
  type A2AReviewerWorkerExecutionDriverControlsSnapshot,
  type A2AReviewerWorkerExecutionPreflightControlsSnapshot,
  type A2AReviewerWorkerSchedulerControlsSnapshot,
  type A2AReviewerWorkerSynthesisControlsSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('A2AReviewerWorkerSynthesisPolicy', () => {
  it('marks bounded local worker records ready for report-only synthesis', () => {
    const policy = new A2AReviewerWorkerSynthesisPolicy();
    const snapshot = policy.evaluate({
      driver: driverReady(),
      controls: synthesisControls(),
    });

    expect(policy.startsExternalInvocation()).toBe(false);
    expect(snapshot).toMatchObject({
      decision: 'ready_for_synthesis_report_only',
      runtimeBehavior: 'report_only_synthesis',
      publicSurfaceImpact: 'none',
      driverDecision: 'executed_bounded_local',
      completedWorkerCount: 3,
      acceptedFindingCount: 3,
      disagreementCount: 0,
      unresolvedFindingCount: 0,
      synthesisState: 'ready_for_report_only_synthesis',
      rollbackMode: 'local_phase_execution',
      rawReviewerDetail: 'not_exposed',
      boundaryGrantKinds: [],
      stopReasons: [],
      source: 'worker_synthesis_policy',
    });
  });

  it('escalates reviewer disagreement to one targeted question', () => {
    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: driverReady(),
      controls: synthesisControls(),
      findings: [
        {
          workerId: 'reviewer_worker_1',
          roleId: 'business_flow_reviewer',
          classification: 'accepted',
        },
        {
          workerId: 'reviewer_worker_2',
          roleId: 'runtime_policy_reviewer',
          classification: 'disagreed',
        },
      ],
    });

    expect(snapshot).toMatchObject({
      decision: 'stopped_disagreement',
      synthesisState: 'targeted_question_required',
      disagreementCount: 1,
      targetedQuestion: 'aggregation_reviewer must ask one targeted question before continuing reviewer synthesis.',
      stopReasons: ['reviewer_disagreement:runtime_policy_reviewer'],
    });
  });

  it('stops repeated unchanged decision-state fingerprints', () => {
    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: driverReady(),
      controls: synthesisControls(),
      fingerprint: {
        decisionStateFingerprint: 'same-product-code-closed-state',
        unchangedCount: 3,
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'stopped_repeated_fingerprint',
      synthesisState: 'stopped',
      stopReasons: [
        'unchanged_decision_state:3',
        'unchanged_limit:3',
      ],
    });
  });

  it('blocks raw detail exposure and external invocation requests', () => {
    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: driverReady(),
      controls: ({
        ...synthesisControls(),
        rawDetailExposure: 'requested',
        modelInvocation: 'enabled',
      } as unknown) as A2AReviewerWorkerSynthesisControlsSnapshot,
      findings: [
        {
          workerId: 'reviewer_worker_1',
          roleId: 'business_flow_reviewer',
          classification: 'accepted',
          exposesRawDetail: true,
        },
      ],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_raw_detail_exposure',
      synthesisState: 'not_started',
      rawReviewerDetail: 'not_exposed',
      stopReasons: [
        'raw_detail_exposure:requested',
        'public_surface:none',
        'model_invocation:enabled',
        'tool_invocation:disabled',
        'mcp_invocation:disabled',
        'hook_invocation:disabled',
        'finding_raw_detail:reviewer_worker_1',
      ],
    });
  });

  it('blocks synthesis when worker budget is lower than completed records', () => {
    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: driverReady(),
      controls: {
        ...synthesisControls(),
        workerBudget: 2,
      },
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_worker_budget_mismatch',
      synthesisState: 'not_started',
      stopReasons: ['worker_budget_mismatch:2'],
    });
  });

  it('blocks synthesis on grant boundary conflicts', () => {
    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: driverReady(),
      controls: {
        ...synthesisControls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_boundary_conflict',
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'synthesis_boundary_conflict:tool',
        'synthesis_boundary_conflict:mcp',
      ],
    });
  });

  it('blocks synthesis when the bounded driver did not execute', () => {
    const scheduler = schedulerReady();
    const blockedDriver = new A2AReviewerWorkerExecutionDriver().execute({
      preflight: preflightReady(scheduler),
      scheduler,
      controls: {
        ...driverControls(),
        workerBudget: 2,
      },
    });

    const snapshot = new A2AReviewerWorkerSynthesisPolicy().evaluate({
      driver: blockedDriver,
      controls: synthesisControls(),
    });

    expect(snapshot).toMatchObject({
      decision: 'blocked_driver_not_ready',
      completedWorkerCount: 0,
      stopReasons: [
        'driver_not_ready:blocked_worker_budget_exceeded',
        'driver_stop:worker_budget_exceeded:2',
      ],
    });
  });
});

function driverReady() {
  const scheduler = schedulerReady();
  return new A2AReviewerWorkerExecutionDriver().execute({
    preflight: preflightReady(scheduler),
    scheduler,
    controls: driverControls(),
  });
}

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

function synthesisControls(): A2AReviewerWorkerSynthesisControlsSnapshot {
  return {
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
  };
}
