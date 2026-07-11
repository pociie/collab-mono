import type {
  A2AReviewerLifecycleRoleContractSnapshot,
} from './a2a-reviewer-lifecycle-policy.js';
import type {
  A2AReviewerRuntimeExecutionBoundarySnapshot,
} from './a2a-reviewer-runtime-execution-boundary-policy.js';

export type A2AReviewerWorkerSchedulerDecision =
  | 'schedule_ready_report_only'
  | 'blocked_boundary_not_ready'
  | 'blocked_worker_permission_not_selected'
  | 'blocked_missing_worker_contract'
  | 'blocked_worker_cap_exceeded'
  | 'blocked_public_surface'
  | 'blocked_boundary_conflict';

export interface A2AReviewerWorkerSchedulerControlsSnapshot {
  readonly workerCap: number;
  readonly maximumReviewRounds: number;
  readonly maximumRevisionCount: number;
  readonly aggregationRule: string;
  readonly synthesisOwner: string;
  readonly rollbackMode: 'local_phase_execution';
  readonly requestedWorkerExecution: 'not_selected' | 'future_worker_proposal';
  readonly publicSurfaceImpact: 'none';
  readonly allowedGrantKinds: readonly string[];
}

export interface A2AReviewerWorkerScheduleSlotSnapshot {
  readonly slotId: string;
  readonly roleId: string;
  readonly batchIndex: number;
  readonly executionState: 'not_started';
  readonly toolGrantKinds: readonly string[];
}

export interface A2AReviewerWorkerSchedulerPolicyInput {
  readonly boundary: A2AReviewerRuntimeExecutionBoundarySnapshot;
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly controls: A2AReviewerWorkerSchedulerControlsSnapshot;
  readonly boundaryConflicts?: readonly string[];
}

export interface A2AReviewerWorkerSchedulerSnapshot {
  readonly scenarioId: string;
  readonly decision: A2AReviewerWorkerSchedulerDecision;
  readonly runtimeBehavior: 'report_only';
  readonly workerExecutionPermission: 'not_selected' | 'future_worker_proposal_only';
  readonly publicSurfaceImpact: 'none';
  readonly boundaryDecision: A2AReviewerRuntimeExecutionBoundarySnapshot['decision'];
  readonly controls: A2AReviewerWorkerSchedulerControlsSnapshot;
  readonly slots: readonly A2AReviewerWorkerScheduleSlotSnapshot[];
  readonly stopReasons: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly source: 'worker_scheduler_policy';
}

export class A2AReviewerWorkerSchedulerPolicy {
  schedule(input: A2AReviewerWorkerSchedulerPolicyInput): A2AReviewerWorkerSchedulerSnapshot {
    const controls = cloneControls(input.controls);
    const roles = input.roles.map(cloneRole);
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...input.boundary.boundaryGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingContracts = missingContractReasons({ roles, controls });

    const decision = schedulerDecision({
      boundary: input.boundary,
      roles,
      controls,
      missingContracts,
      boundaryGrantKinds,
    });

    return {
      scenarioId: input.boundary.scenarioId,
      decision,
      runtimeBehavior: 'report_only',
      workerExecutionPermission: decision === 'schedule_ready_report_only'
        ? 'future_worker_proposal_only'
        : 'not_selected',
      publicSurfaceImpact: 'none',
      boundaryDecision: input.boundary.decision,
      controls,
      slots: decision === 'schedule_ready_report_only' ? scheduleSlots(roles) : [],
      stopReasons: stopReasonsFor({
        decision,
        boundary: input.boundary,
        missingContracts,
        boundaryGrantKinds,
        controls,
      }),
      boundaryGrantKinds,
      source: 'worker_scheduler_policy',
    };
  }

  isWorkerExecutionStarted(): false {
    return false;
  }
}

function schedulerDecision(input: {
  readonly boundary: A2AReviewerRuntimeExecutionBoundarySnapshot;
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly controls: A2AReviewerWorkerSchedulerControlsSnapshot;
  readonly missingContracts: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
}): A2AReviewerWorkerSchedulerDecision {
  if (input.boundary.decision !== 'proposal_ready_report_only') {
    return 'blocked_boundary_not_ready';
  }
  if (input.controls.requestedWorkerExecution === 'not_selected') {
    return 'blocked_worker_permission_not_selected';
  }
  if (input.controls.publicSurfaceImpact !== 'none') {
    return 'blocked_public_surface';
  }
  if (input.missingContracts.length > 0) {
    return 'blocked_missing_worker_contract';
  }
  if (input.roles.length > input.controls.workerCap) {
    return 'blocked_worker_cap_exceeded';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'blocked_boundary_conflict';
  }
  return 'schedule_ready_report_only';
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerWorkerSchedulerDecision;
  readonly boundary: A2AReviewerRuntimeExecutionBoundarySnapshot;
  readonly missingContracts: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly controls: A2AReviewerWorkerSchedulerControlsSnapshot;
}): readonly string[] {
  if (input.decision === 'blocked_boundary_not_ready') {
    return [
      `boundary_not_ready:${input.boundary.decision}`,
      ...input.boundary.stopReasons.map(reason => `boundary_stop:${reason}`),
    ];
  }
  if (input.decision === 'blocked_worker_permission_not_selected') {
    return [`worker_execution_not_selected:${input.controls.requestedWorkerExecution}`];
  }
  if (input.decision === 'blocked_public_surface') {
    return [`public_surface_not_allowed:${input.controls.publicSurfaceImpact}`];
  }
  if (input.decision === 'blocked_missing_worker_contract') {
    return input.missingContracts;
  }
  if (input.decision === 'blocked_worker_cap_exceeded') {
    return [`worker_cap_exceeded:${input.controls.workerCap}`];
  }
  if (input.decision === 'blocked_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `tool_boundary_conflict:${kind}`);
  }
  return [];
}

function missingContractReasons(input: {
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly controls: A2AReviewerWorkerSchedulerControlsSnapshot;
}): readonly string[] {
  const reasons: string[] = [];
  if (input.roles.length === 0) {
    reasons.push('worker_roles_missing');
  }
  if (input.roles.some(roleMissingRequiredField)) {
    reasons.push('worker_role_contract_incomplete');
  }
  if (input.controls.workerCap <= 0) {
    reasons.push('worker_cap_missing');
  }
  if (input.controls.maximumReviewRounds <= 0) {
    reasons.push('maximum_review_rounds_missing');
  }
  if (input.controls.maximumRevisionCount <= 0) {
    reasons.push('maximum_revision_count_missing');
  }
  if (input.controls.aggregationRule.trim().length === 0) {
    reasons.push('aggregation_rule_missing');
  }
  if (input.controls.synthesisOwner.trim().length === 0) {
    reasons.push('synthesis_owner_missing');
  }
  return uniqueStrings(reasons);
}

function scheduleSlots(
  roles: readonly A2AReviewerLifecycleRoleContractSnapshot[],
): readonly A2AReviewerWorkerScheduleSlotSnapshot[] {
  return roles.map((role, index) => ({
    slotId: `reviewer_slot_${index + 1}`,
    roleId: role.roleId,
    batchIndex: 0,
    executionState: 'not_started',
    toolGrantKinds: [],
  }));
}

function roleMissingRequiredField(role: A2AReviewerLifecycleRoleContractSnapshot): boolean {
  return role.roleId.trim().length === 0
    || role.purpose.trim().length === 0
    || role.evidenceRefs.length === 0
    || role.expectedResponseContract.trim().length === 0
    || role.timeoutBehavior.trim().length === 0;
}

function cloneRole(
  role: A2AReviewerLifecycleRoleContractSnapshot,
): A2AReviewerLifecycleRoleContractSnapshot {
  return {
    ...role,
    evidenceRefs: [...role.evidenceRefs],
  };
}

function cloneControls(
  controls: A2AReviewerWorkerSchedulerControlsSnapshot,
): A2AReviewerWorkerSchedulerControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
