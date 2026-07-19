export type A2AReviewerLifecycleMode =
  | 'local_phase_execution'
  | 'hardening_ready_report_only';

export type A2AReviewerLifecycleDecision =
  | 'hardening_ready_report_only'
  | 'blocked_missing_controls'
  | 'stopped_repeated_fingerprint'
  | 'stopped_budget_exhausted'
  | 'stopped_boundary_conflict'
  | 'stopped_disagreement';

export interface A2AReviewerLifecycleRoleContractSnapshot {
  readonly roleId: string;
  readonly purpose: string;
  readonly evidenceRefs: readonly string[];
  readonly expectedResponseContract: string;
  readonly timeoutBehavior: string;
}

export interface A2AReviewerLifecycleControlsSnapshot {
  readonly workerCap: number;
  readonly maximumReviewRounds: number;
  readonly unchangedFingerprintLimit: number;
  readonly maximumRevisionCount: number;
  readonly aggregationRule: string;
  readonly synthesisOwner: string;
  readonly disagreementPolicy: string;
  readonly rollbackMode: 'local_phase_execution';
  readonly allowedGrantKinds: readonly string[];
  readonly tokenBudget?: string;
  readonly timeBudget?: string;
}

export interface A2AReviewerLifecycleFingerprintSnapshot {
  readonly currentFingerprint: string;
  readonly unchangedCount: number;
}

export interface A2AReviewerLifecyclePlanSnapshot {
  readonly scenarioId: string;
  readonly mode: A2AReviewerLifecycleMode;
  readonly decision: A2AReviewerLifecycleDecision;
  readonly runtimeBehavior: 'report_only';
  readonly publicSurfaceImpact: 'none';
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly roleCount: number;
  readonly evidenceRefs: readonly string[];
  readonly controls: A2AReviewerLifecycleControlsSnapshot;
  readonly fingerprint?: A2AReviewerLifecycleFingerprintSnapshot;
  readonly stopReasons: readonly string[];
  readonly rejectedReasons: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly problem?: string;
  readonly rootCause?: string;
  readonly source: 'lifecycle_hardening_policy';
}

export interface A2AReviewerLifecyclePolicyInput {
  readonly scenarioId: string;
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly evidenceRefs: readonly string[];
  readonly controls: A2AReviewerLifecycleControlsSnapshot;
  readonly fingerprint?: A2AReviewerLifecycleFingerprintSnapshot;
  readonly reviewRound?: number;
  readonly reviewerDisagreements?: readonly string[];
  readonly boundaryConflicts?: readonly string[];
}

export class A2AReviewerLifecyclePlan {
  private constructor(private readonly value: A2AReviewerLifecyclePlanSnapshot) {}

  static fromSnapshot(snapshot: A2AReviewerLifecyclePlanSnapshot): A2AReviewerLifecyclePlan {
    return new A2AReviewerLifecyclePlan(clonePlanSnapshot(snapshot));
  }

  decision(): A2AReviewerLifecycleDecision {
    return this.value.decision;
  }

  mode(): A2AReviewerLifecycleMode {
    return this.value.mode;
  }

  isRuntimeExecutionAllowed(): boolean {
    return false;
  }

  toSnapshot(): A2AReviewerLifecyclePlanSnapshot {
    return clonePlanSnapshot(this.value);
  }
}

export class A2AReviewerLifecyclePolicy {
  evaluate(input: A2AReviewerLifecyclePolicyInput): A2AReviewerLifecyclePlan {
    const controls = cloneControls(input.controls);
    const roles = input.roles.map(cloneRole);
    const evidenceRefs = [...input.evidenceRefs];
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingControls = missingControlReasons({ ...input, roles, evidenceRefs, controls });
    const budgetReasons = budgetStopReasons({ ...input, roles, controls });
    const repeatedFingerprint = input.fingerprint
      && input.fingerprint.unchangedCount >= controls.unchangedFingerprintLimit;
    const disagreements = input.reviewerDisagreements ?? [];

    const decision = lifecycleDecision({
      missingControls,
      boundaryGrantKinds,
      budgetReasons,
      repeatedFingerprint: repeatedFingerprint === true,
      disagreements,
    });
    const stopReasons = stopReasonsFor({
      decision,
      missingControls,
      boundaryGrantKinds,
      budgetReasons,
      repeatedFingerprint: repeatedFingerprint === true,
      disagreements,
    });

    return A2AReviewerLifecyclePlan.fromSnapshot({
      scenarioId: input.scenarioId,
      mode: decision === 'hardening_ready_report_only'
        ? 'hardening_ready_report_only'
        : 'local_phase_execution',
      decision,
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
      roles,
      roleCount: roles.length,
      evidenceRefs,
      controls,
      fingerprint: input.fingerprint ? { ...input.fingerprint } : undefined,
      stopReasons,
      rejectedReasons: decision === 'hardening_ready_report_only' ? [] : stopReasons,
      boundaryGrantKinds,
      problem: repeatedFingerprint
        ? 'local_phase_execution repeated unchanged plan-loop decisions'
        : undefined,
      rootCause: repeatedFingerprint
        ? 'composed harness packets returned to broad discovery instead of a bounded target or scenario'
        : undefined,
      source: 'lifecycle_hardening_policy',
    });
  }
}

function lifecycleDecision(input: {
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly budgetReasons: readonly string[];
  readonly repeatedFingerprint: boolean;
  readonly disagreements: readonly string[];
}): A2AReviewerLifecycleDecision {
  if (input.missingControls.length > 0) {
    return 'blocked_missing_controls';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'stopped_boundary_conflict';
  }
  if (input.budgetReasons.length > 0) {
    return 'stopped_budget_exhausted';
  }
  if (input.repeatedFingerprint) {
    return 'stopped_repeated_fingerprint';
  }
  if (input.disagreements.length > 0) {
    return 'stopped_disagreement';
  }
  return 'hardening_ready_report_only';
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerLifecycleDecision;
  readonly missingControls: readonly string[];
  readonly boundaryGrantKinds: readonly string[];
  readonly budgetReasons: readonly string[];
  readonly repeatedFingerprint: boolean;
  readonly disagreements: readonly string[];
}): readonly string[] {
  if (input.decision === 'blocked_missing_controls') {
    return input.missingControls;
  }
  if (input.decision === 'stopped_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `tool_boundary_conflict:${kind}`);
  }
  if (input.decision === 'stopped_budget_exhausted') {
    return input.budgetReasons;
  }
  if (input.decision === 'stopped_repeated_fingerprint') {
    return ['unchanged_decision_fingerprint_limit_reached'];
  }
  if (input.decision === 'stopped_disagreement') {
    return input.disagreements.map(disagreement => `reviewer_disagreement:${disagreement}`);
  }
  return [];
}

function missingControlReasons(input: {
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly evidenceRefs: readonly string[];
  readonly controls: A2AReviewerLifecycleControlsSnapshot;
}): readonly string[] {
  const reasons: string[] = [];
  if (input.roles.length === 0) {
    reasons.push('reviewer_roles_missing');
  }
  if (input.evidenceRefs.length === 0) {
    reasons.push('evidence_refs_missing');
  }
  if (input.roles.some(roleMissingRequiredField)) {
    reasons.push('reviewer_role_contract_incomplete');
  }
  if (input.controls.workerCap <= 0) {
    reasons.push('worker_cap_missing');
  }
  if (input.controls.maximumReviewRounds <= 0) {
    reasons.push('maximum_review_rounds_missing');
  }
  if (input.controls.unchangedFingerprintLimit <= 0) {
    reasons.push('unchanged_fingerprint_limit_missing');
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
  if (input.controls.disagreementPolicy.trim().length === 0) {
    reasons.push('disagreement_policy_missing');
  }
  return uniqueStrings(reasons);
}

function budgetStopReasons(input: {
  readonly roles: readonly A2AReviewerLifecycleRoleContractSnapshot[];
  readonly controls: A2AReviewerLifecycleControlsSnapshot;
  readonly reviewRound?: number;
}): readonly string[] {
  const reasons: string[] = [];
  if (input.roles.length > input.controls.workerCap) {
    reasons.push('worker_cap_exceeded');
  }
  if ((input.reviewRound ?? 1) > input.controls.maximumReviewRounds) {
    reasons.push('maximum_review_rounds_exceeded');
  }
  return reasons;
}

function roleMissingRequiredField(role: A2AReviewerLifecycleRoleContractSnapshot): boolean {
  return role.roleId.trim().length === 0
    || role.purpose.trim().length === 0
    || role.evidenceRefs.length === 0
    || role.expectedResponseContract.trim().length === 0
    || role.timeoutBehavior.trim().length === 0;
}

function clonePlanSnapshot(snapshot: A2AReviewerLifecyclePlanSnapshot): A2AReviewerLifecyclePlanSnapshot {
  return {
    ...snapshot,
    roles: snapshot.roles.map(cloneRole),
    evidenceRefs: [...snapshot.evidenceRefs],
    controls: cloneControls(snapshot.controls),
    fingerprint: snapshot.fingerprint ? { ...snapshot.fingerprint } : undefined,
    stopReasons: [...snapshot.stopReasons],
    rejectedReasons: [...snapshot.rejectedReasons],
    boundaryGrantKinds: [...snapshot.boundaryGrantKinds],
  };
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
  controls: A2AReviewerLifecycleControlsSnapshot,
): A2AReviewerLifecycleControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
