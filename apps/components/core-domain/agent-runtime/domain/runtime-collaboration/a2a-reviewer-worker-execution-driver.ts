import type {
  A2AReviewerWorkerExecutionPreflightSnapshot,
} from './a2a-reviewer-worker-execution-preflight-policy.js';
import type {
  A2AReviewerWorkerSchedulerSnapshot,
} from './a2a-reviewer-worker-scheduler-policy.js';

export type A2AReviewerWorkerExecutionDriverDecision =
  | 'executed_bounded_local'
  | 'blocked_preflight_not_ready'
  | 'blocked_missing_driver_control'
  | 'blocked_worker_budget_exceeded'
  | 'blocked_invocation_policy_conflict'
  | 'blocked_boundary_conflict';

export interface A2AReviewerWorkerExecutionDriverControlsSnapshot {
  readonly executionRoot: string;
  readonly driverId: string;
  readonly workerBudget: number;
  readonly aggregationRule: string;
  readonly aggregationOwner: string;
  readonly rollbackMode: 'local_phase_execution';
  readonly modelInvocation: 'disabled';
  readonly toolInvocation: 'disabled';
  readonly mcpInvocation: 'disabled';
  readonly hookInvocation: 'disabled';
  readonly publicSurfaceImpact: 'none';
  readonly allowedGrantKinds: readonly string[];
}

export interface A2AReviewerWorkerExecutionDriverInput {
  readonly preflight: A2AReviewerWorkerExecutionPreflightSnapshot;
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionDriverControlsSnapshot;
  readonly boundaryConflicts?: readonly string[];
}

export interface A2AReviewerWorkerExecutionRecordSnapshot {
  readonly workerId: string;
  readonly slotId: string;
  readonly roleId: string;
  readonly executionState: 'completed';
  readonly outputKind: 'local_review_state_record';
  readonly modelInvocation: 'not_called';
  readonly toolInvocation: 'not_called';
  readonly mcpInvocation: 'not_called';
  readonly hookInvocation: 'not_loaded';
  readonly publicPayload: 'not_exposed';
  readonly grantKinds: readonly string[];
}

export interface A2AReviewerWorkerExecutionDriverSnapshot {
  readonly scenarioId: string;
  readonly decision: A2AReviewerWorkerExecutionDriverDecision;
  readonly runtimeBehavior: 'driver_behavior';
  readonly publicSurfaceImpact: 'none';
  readonly preflightDecision: A2AReviewerWorkerExecutionPreflightSnapshot['decision'];
  readonly schedulerDecision: A2AReviewerWorkerSchedulerSnapshot['decision'];
  readonly controls: A2AReviewerWorkerExecutionDriverControlsSnapshot;
  readonly workerRecords: readonly A2AReviewerWorkerExecutionRecordSnapshot[];
  readonly aggregation: {
    readonly rule: string;
    readonly owner: string;
    readonly completedWorkerCount: number;
    readonly state: 'not_started' | 'ready_for_synthesis';
  };
  readonly rollbackMode: 'local_phase_execution';
  readonly stopReasons: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly source: 'worker_execution_driver';
}

export class A2AReviewerWorkerExecutionDriver {
  execute(input: A2AReviewerWorkerExecutionDriverInput): A2AReviewerWorkerExecutionDriverSnapshot {
    const controls = cloneControls(input.controls);
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...input.preflight.boundaryGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingControls = missingControlReasons(controls);
    const decision = driverDecision({
      preflight: input.preflight,
      scheduler: input.scheduler,
      controls,
      missingControls,
      boundaryGrantKinds,
    });
    const workerRecords = decision === 'executed_bounded_local'
      ? workerExecutionRecords(input.scheduler)
      : [];

    return {
      scenarioId: input.preflight.scenarioId,
      decision,
      runtimeBehavior: 'driver_behavior',
      publicSurfaceImpact: 'none',
      preflightDecision: input.preflight.decision,
      schedulerDecision: input.scheduler.decision,
      controls,
      workerRecords,
      aggregation: {
        rule: controls.aggregationRule,
        owner: controls.aggregationOwner,
        completedWorkerCount: workerRecords.length,
        state: workerRecords.length > 0 ? 'ready_for_synthesis' : 'not_started',
      },
      rollbackMode: controls.rollbackMode,
      stopReasons: stopReasonsFor({
        decision,
        preflight: input.preflight,
        scheduler: input.scheduler,
        controls,
        missingControls,
        boundaryGrantKinds,
      }),
      boundaryGrantKinds,
      source: 'worker_execution_driver',
    };
  }

  startsExternalInvocation(): false {
    return false;
  }
}

function driverDecision(input: {
  readonly preflight: A2AReviewerWorkerExecutionPreflightSnapshot;
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionDriverControlsSnapshot;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): A2AReviewerWorkerExecutionDriverDecision {
  if (
    input.preflight.decision !== 'preflight_ready_report_only'
    || input.scheduler.decision !== 'schedule_ready_report_only'
  ) {
    return 'blocked_preflight_not_ready';
  }
  if (input.missingControls.length > 0) {
    return 'blocked_missing_driver_control';
  }
  if (
    input.controls.modelInvocation !== 'disabled'
    || input.controls.toolInvocation !== 'disabled'
    || input.controls.mcpInvocation !== 'disabled'
    || input.controls.hookInvocation !== 'disabled'
    || input.controls.publicSurfaceImpact !== 'none'
  ) {
    return 'blocked_invocation_policy_conflict';
  }
  if (input.scheduler.slots.length > input.controls.workerBudget) {
    return 'blocked_worker_budget_exceeded';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'blocked_boundary_conflict';
  }
  return 'executed_bounded_local';
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerWorkerExecutionDriverDecision;
  readonly preflight: A2AReviewerWorkerExecutionPreflightSnapshot;
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionDriverControlsSnapshot;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): readonly string[] {
  if (input.decision === 'blocked_preflight_not_ready') {
    return [
      `preflight_not_ready:${input.preflight.decision}`,
      `scheduler_not_ready:${input.scheduler.decision}`,
      ...input.preflight.stopReasons.map(reason => `preflight_stop:${reason}`),
      ...input.scheduler.stopReasons.map(reason => `scheduler_stop:${reason}`),
    ];
  }
  if (input.decision === 'blocked_missing_driver_control') {
    return input.missingControls;
  }
  if (input.decision === 'blocked_invocation_policy_conflict') {
    return [
      `model_invocation:${input.controls.modelInvocation}`,
      `tool_invocation:${input.controls.toolInvocation}`,
      `mcp_invocation:${input.controls.mcpInvocation}`,
      `hook_invocation:${input.controls.hookInvocation}`,
      `public_surface:${input.controls.publicSurfaceImpact}`,
    ];
  }
  if (input.decision === 'blocked_worker_budget_exceeded') {
    return [`worker_budget_exceeded:${input.controls.workerBudget}`];
  }
  if (input.decision === 'blocked_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `driver_boundary_conflict:${kind}`);
  }
  return [];
}

function workerExecutionRecords(
  scheduler: A2AReviewerWorkerSchedulerSnapshot,
): readonly A2AReviewerWorkerExecutionRecordSnapshot[] {
  return scheduler.slots.map((slot, index) => ({
    workerId: `reviewer_worker_${index + 1}`,
    slotId: slot.slotId,
    roleId: slot.roleId,
    executionState: 'completed',
    outputKind: 'local_review_state_record',
    modelInvocation: 'not_called',
    toolInvocation: 'not_called',
    mcpInvocation: 'not_called',
    hookInvocation: 'not_loaded',
    publicPayload: 'not_exposed',
    grantKinds: [],
  }));
}

function missingControlReasons(
  controls: A2AReviewerWorkerExecutionDriverControlsSnapshot,
): readonly string[] {
  const reasons: string[] = [];
  if (controls.executionRoot.trim().length === 0) {
    reasons.push('execution_root_missing');
  }
  if (controls.driverId.trim().length === 0) {
    reasons.push('driver_id_missing');
  }
  if (controls.workerBudget <= 0) {
    reasons.push('worker_budget_missing');
  }
  if (controls.aggregationRule.trim().length === 0) {
    reasons.push('aggregation_rule_missing');
  }
  if (controls.aggregationOwner.trim().length === 0) {
    reasons.push('aggregation_owner_missing');
  }
  return uniqueStrings(reasons);
}

function cloneControls(
  controls: A2AReviewerWorkerExecutionDriverControlsSnapshot,
): A2AReviewerWorkerExecutionDriverControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
