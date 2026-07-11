import type {
  A2AReviewerWorkerSchedulerSnapshot,
} from './a2a-reviewer-worker-scheduler-policy.js';

export type A2AReviewerWorkerExecutionPreflightDecision =
  | 'preflight_ready_report_only'
  | 'blocked_scheduler_not_ready'
  | 'blocked_driver_not_selected'
  | 'blocked_missing_preflight_control'
  | 'blocked_public_surface'
  | 'blocked_boundary_conflict';

export interface A2AReviewerWorkerExecutionPreflightControlsSnapshot {
  readonly executionRoot: string;
  readonly driverBoundary: string;
  readonly modelBoundary: string;
  readonly toolBoundary: string;
  readonly mcpBoundary: string;
  readonly hookBoundary: string;
  readonly rollbackOwner: string;
  readonly requestedExecution: 'not_selected' | 'future_driver_proposal';
  readonly publicSurfaceImpact: 'none' | 'public_contract_gate_required';
  readonly allowedGrantKinds: readonly string[];
}

export interface A2AReviewerWorkerExecutionPreflightPolicyInput {
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot;
  readonly boundaryConflicts?: readonly string[];
}

export interface A2AReviewerWorkerExecutionPreflightSnapshot {
  readonly scenarioId: string;
  readonly decision: A2AReviewerWorkerExecutionPreflightDecision;
  readonly runtimeBehavior: 'report_only';
  readonly executionPermission: 'not_selected' | 'future_driver_proposal_only';
  readonly publicSurfaceImpact: 'none';
  readonly schedulerDecision: A2AReviewerWorkerSchedulerSnapshot['decision'];
  readonly controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot;
  readonly slotCount: number;
  readonly stopReasons: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly source: 'worker_execution_preflight_policy';
}

export class A2AReviewerWorkerExecutionPreflightPolicy {
  evaluate(
    input: A2AReviewerWorkerExecutionPreflightPolicyInput,
  ): A2AReviewerWorkerExecutionPreflightSnapshot {
    const controls = cloneControls(input.controls);
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingControls = missingControlReasons(controls);

    const decision = preflightDecision({
      scheduler: input.scheduler,
      controls,
      missingControls,
      boundaryGrantKinds,
    });

    return {
      scenarioId: input.scheduler.scenarioId,
      decision,
      runtimeBehavior: 'report_only',
      executionPermission: decision === 'preflight_ready_report_only'
        ? 'future_driver_proposal_only'
        : 'not_selected',
      publicSurfaceImpact: 'none',
      schedulerDecision: input.scheduler.decision,
      controls,
      slotCount: input.scheduler.slots.length,
      stopReasons: stopReasonsFor({
        decision,
        scheduler: input.scheduler,
        controls,
        missingControls,
        boundaryGrantKinds,
      }),
      boundaryGrantKinds,
      source: 'worker_execution_preflight_policy',
    };
  }

  isRuntimeWorkerExecutionStarted(): false {
    return false;
  }
}

function preflightDecision(input: {
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): A2AReviewerWorkerExecutionPreflightDecision {
  if (input.scheduler.decision !== 'schedule_ready_report_only') {
    return 'blocked_scheduler_not_ready';
  }
  if (input.controls.requestedExecution === 'not_selected') {
    return 'blocked_driver_not_selected';
  }
  if (input.controls.publicSurfaceImpact !== 'none') {
    return 'blocked_public_surface';
  }
  if (input.missingControls.length > 0) {
    return 'blocked_missing_preflight_control';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'blocked_boundary_conflict';
  }
  return 'preflight_ready_report_only';
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerWorkerExecutionPreflightDecision;
  readonly scheduler: A2AReviewerWorkerSchedulerSnapshot;
  readonly controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): readonly string[] {
  if (input.decision === 'blocked_scheduler_not_ready') {
    return [
      `scheduler_not_ready:${input.scheduler.decision}`,
      ...input.scheduler.stopReasons.map(reason => `scheduler_stop:${reason}`),
    ];
  }
  if (input.decision === 'blocked_driver_not_selected') {
    return [`driver_execution_not_selected:${input.controls.requestedExecution}`];
  }
  if (input.decision === 'blocked_public_surface') {
    return [`public_surface_not_allowed:${input.controls.publicSurfaceImpact}`];
  }
  if (input.decision === 'blocked_missing_preflight_control') {
    return input.missingControls;
  }
  if (input.decision === 'blocked_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `execution_boundary_conflict:${kind}`);
  }
  return [];
}

function missingControlReasons(
  controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot,
): readonly string[] {
  const reasons: string[] = [];
  if (controls.executionRoot.trim().length === 0) {
    reasons.push('execution_root_missing');
  }
  if (controls.driverBoundary.trim().length === 0) {
    reasons.push('driver_boundary_missing');
  }
  if (controls.modelBoundary.trim().length === 0) {
    reasons.push('model_boundary_missing');
  }
  if (controls.toolBoundary.trim().length === 0) {
    reasons.push('tool_boundary_missing');
  }
  if (controls.mcpBoundary.trim().length === 0) {
    reasons.push('mcp_boundary_missing');
  }
  if (controls.hookBoundary.trim().length === 0) {
    reasons.push('hook_boundary_missing');
  }
  if (controls.rollbackOwner.trim().length === 0) {
    reasons.push('rollback_owner_missing');
  }
  return uniqueStrings(reasons);
}

function cloneControls(
  controls: A2AReviewerWorkerExecutionPreflightControlsSnapshot,
): A2AReviewerWorkerExecutionPreflightControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
