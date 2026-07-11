import type {
  A2AReviewerLifecyclePlanSnapshot,
} from './a2a-reviewer-lifecycle-policy.js';

export type A2AReviewerRuntimeExecutionBoundaryDecision =
  | 'proposal_ready_report_only'
  | 'blocked_lifecycle_not_ready'
  | 'blocked_runtime_permission_not_selected'
  | 'blocked_missing_execution_controls'
  | 'blocked_boundary_conflict';

export interface A2AReviewerRuntimeExecutionBoundaryControlsSnapshot {
  readonly lifecycleRoot: string;
  readonly executionCoordinator: string;
  readonly rollbackOwner: string;
  readonly stopCondition: string;
  readonly aggregationRule: string;
  readonly toolBoundary: string;
  readonly requestedRuntimePermission: 'not_selected' | 'future_execution_proposal';
  readonly allowedGrantKinds: readonly string[];
}

export interface A2AReviewerRuntimeExecutionBoundaryPolicyInput {
  readonly lifecycle: A2AReviewerLifecyclePlanSnapshot;
  readonly controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot;
  readonly boundaryConflicts?: readonly string[];
}

export interface A2AReviewerRuntimeExecutionBoundarySnapshot {
  readonly scenarioId: string;
  readonly decision: A2AReviewerRuntimeExecutionBoundaryDecision;
  readonly runtimeBehavior: 'report_only';
  readonly runtimeExecutionPermission: 'not_selected' | 'future_proposal_only';
  readonly publicSurfaceImpact: 'none';
  readonly lifecycleDecision: A2AReviewerLifecyclePlanSnapshot['decision'];
  readonly lifecycleMode: A2AReviewerLifecyclePlanSnapshot['mode'];
  readonly controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot;
  readonly stopReasons: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly source: 'runtime_execution_boundary_policy';
}

export class A2AReviewerRuntimeExecutionBoundaryPolicy {
  evaluate(input: A2AReviewerRuntimeExecutionBoundaryPolicyInput):
  A2AReviewerRuntimeExecutionBoundarySnapshot {
    const controls = cloneControls(input.controls);
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...input.lifecycle.boundaryGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingControls = missingControlReasons(controls);

    const decision = boundaryDecision({
      lifecycle: input.lifecycle,
      controls,
      missingControls,
      boundaryGrantKinds,
    });

    return {
      scenarioId: input.lifecycle.scenarioId,
      decision,
      runtimeBehavior: 'report_only',
      runtimeExecutionPermission: decision === 'proposal_ready_report_only'
        ? 'future_proposal_only'
        : 'not_selected',
      publicSurfaceImpact: 'none',
      lifecycleDecision: input.lifecycle.decision,
      lifecycleMode: input.lifecycle.mode,
      controls,
      stopReasons: stopReasonsFor({
        decision,
        missingControls,
        boundaryGrantKinds,
        lifecycle: input.lifecycle,
        controls,
      }),
      boundaryGrantKinds,
      source: 'runtime_execution_boundary_policy',
    };
  }

  isRuntimeExecutionAllowed(): false {
    return false;
  }
}

function boundaryDecision(input: {
  readonly lifecycle: A2AReviewerLifecyclePlanSnapshot;
  readonly controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): A2AReviewerRuntimeExecutionBoundaryDecision {
  if (
    input.lifecycle.decision !== 'hardening_ready_report_only'
    || input.lifecycle.mode !== 'hardening_ready_report_only'
  ) {
    return 'blocked_lifecycle_not_ready';
  }
  if (input.controls.requestedRuntimePermission === 'not_selected') {
    return 'blocked_runtime_permission_not_selected';
  }
  if (input.missingControls.length > 0) {
    return 'blocked_missing_execution_controls';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'blocked_boundary_conflict';
  }
  return 'proposal_ready_report_only';
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerRuntimeExecutionBoundaryDecision;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly lifecycle: A2AReviewerLifecyclePlanSnapshot;
  readonly controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot;
}): readonly string[] {
  if (input.decision === 'blocked_lifecycle_not_ready') {
    return [
      `lifecycle_not_ready:${input.lifecycle.decision}`,
      ...input.lifecycle.stopReasons.map(reason => `lifecycle_stop:${reason}`),
    ];
  }
  if (input.decision === 'blocked_runtime_permission_not_selected') {
    return [`runtime_permission_not_selected:${input.controls.requestedRuntimePermission}`];
  }
  if (input.decision === 'blocked_missing_execution_controls') {
    return input.missingControls;
  }
  if (input.decision === 'blocked_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `tool_boundary_conflict:${kind}`);
  }
  return [];
}

function missingControlReasons(
  controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
): readonly string[] {
  const reasons: string[] = [];
  if (controls.lifecycleRoot.trim().length === 0) {
    reasons.push('lifecycle_root_missing');
  }
  if (controls.executionCoordinator.trim().length === 0) {
    reasons.push('execution_coordinator_missing');
  }
  if (controls.rollbackOwner.trim().length === 0) {
    reasons.push('rollback_owner_missing');
  }
  if (controls.stopCondition.trim().length === 0) {
    reasons.push('stop_condition_missing');
  }
  if (controls.aggregationRule.trim().length === 0) {
    reasons.push('aggregation_rule_missing');
  }
  if (controls.toolBoundary.trim().length === 0) {
    reasons.push('tool_boundary_missing');
  }
  return uniqueStrings(reasons);
}

function cloneControls(
  controls: A2AReviewerRuntimeExecutionBoundaryControlsSnapshot,
): A2AReviewerRuntimeExecutionBoundaryControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
