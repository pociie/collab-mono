import type {
  A2AReviewerWorkerExecutionDriverSnapshot,
} from './a2a-reviewer-worker-execution-driver.js';

export type A2AReviewerWorkerSynthesisDecision =
  | 'ready_for_synthesis_report_only'
  | 'blocked_driver_not_ready'
  | 'blocked_missing_synthesis_control'
  | 'blocked_worker_budget_mismatch'
  | 'blocked_raw_detail_exposure'
  | 'blocked_boundary_conflict'
  | 'stopped_repeated_fingerprint'
  | 'stopped_disagreement';

export interface A2AReviewerWorkerSynthesisControlsSnapshot {
  readonly synthesisRoot: string;
  readonly synthesisOwner: string;
  readonly aggregationRule: string;
  readonly workerBudget: number;
  readonly unchangedFingerprintLimit: number;
  readonly disagreementPolicy: 'escalate_to_targeted_question';
  readonly rollbackMode: 'local_phase_execution';
  readonly rawDetailExposure: 'disabled';
  readonly publicSurfaceImpact: 'none';
  readonly modelInvocation: 'disabled';
  readonly toolInvocation: 'disabled';
  readonly mcpInvocation: 'disabled';
  readonly hookInvocation: 'disabled';
  readonly allowedGrantKinds: readonly string[];
}

export interface A2AReviewerWorkerSynthesisFingerprintSnapshot {
  readonly decisionStateFingerprint: string;
  readonly unchangedCount: number;
}

export interface A2AReviewerWorkerSynthesisFindingSnapshot {
  readonly workerId: string;
  readonly roleId: string;
  readonly classification: 'accepted' | 'disagreed' | 'unresolved';
  readonly exposesRawDetail?: boolean;
}

export interface A2AReviewerWorkerSynthesisInput {
  readonly driver: A2AReviewerWorkerExecutionDriverSnapshot;
  readonly controls: A2AReviewerWorkerSynthesisControlsSnapshot;
  readonly findings?: readonly A2AReviewerWorkerSynthesisFindingSnapshot[];
  readonly fingerprint?: A2AReviewerWorkerSynthesisFingerprintSnapshot;
  readonly boundaryConflicts?: readonly string[];
}

export interface A2AReviewerWorkerSynthesisSnapshot {
  readonly scenarioId: string;
  readonly decision: A2AReviewerWorkerSynthesisDecision;
  readonly runtimeBehavior: 'report_only_synthesis';
  readonly publicSurfaceImpact: 'none';
  readonly driverDecision: A2AReviewerWorkerExecutionDriverSnapshot['decision'];
  readonly controls: A2AReviewerWorkerSynthesisControlsSnapshot;
  readonly completedWorkerCount: number;
  readonly acceptedFindingCount: number;
  readonly disagreementCount: number;
  readonly unresolvedFindingCount: number;
  readonly synthesisState: 'not_started' | 'ready_for_report_only_synthesis' | 'targeted_question_required' | 'stopped';
  readonly targetedQuestion?: string;
  readonly rollbackMode: 'local_phase_execution';
  readonly rawReviewerDetail: 'not_exposed';
  readonly boundaryGrantKinds: readonly string[];
  readonly stopReasons: readonly string[];
  readonly source: 'worker_synthesis_policy';
}

export class A2AReviewerWorkerSynthesisPolicy {
  evaluate(input: A2AReviewerWorkerSynthesisInput): A2AReviewerWorkerSynthesisSnapshot {
    const controls = cloneControls(input.controls);
    const findings = input.findings ?? findingsFromDriver(input.driver);
    const boundaryGrantKinds = uniqueStrings([
      ...controls.allowedGrantKinds,
      ...input.driver.boundaryGrantKinds,
      ...(input.boundaryConflicts ?? []),
    ]);
    const missingControls = missingControlReasons(controls);
    const decision = synthesisDecision({
      driver: input.driver,
      controls,
      findings,
      fingerprint: input.fingerprint,
      boundaryGrantKinds,
      missingControls,
    });
    const counts = countFindings(findings);

    return {
      scenarioId: input.driver.scenarioId,
      decision,
      runtimeBehavior: 'report_only_synthesis',
      publicSurfaceImpact: 'none',
      driverDecision: input.driver.decision,
      controls,
      completedWorkerCount: input.driver.workerRecords.length,
      acceptedFindingCount: counts.accepted,
      disagreementCount: counts.disagreed,
      unresolvedFindingCount: counts.unresolved,
      synthesisState: synthesisStateFor(decision),
      targetedQuestion: targetedQuestionFor(decision, controls),
      rollbackMode: controls.rollbackMode,
      rawReviewerDetail: 'not_exposed',
      boundaryGrantKinds,
      stopReasons: stopReasonsFor({
        decision,
        driver: input.driver,
        controls,
        findings,
        fingerprint: input.fingerprint,
        boundaryGrantKinds,
        missingControls,
      }),
      source: 'worker_synthesis_policy',
    };
  }

  startsExternalInvocation(): false {
    return false;
  }
}

function synthesisDecision(input: {
  readonly driver: A2AReviewerWorkerExecutionDriverSnapshot;
  readonly controls: A2AReviewerWorkerSynthesisControlsSnapshot;
  readonly findings: readonly A2AReviewerWorkerSynthesisFindingSnapshot[];
  readonly fingerprint?: A2AReviewerWorkerSynthesisFingerprintSnapshot;
  readonly boundaryGrantKinds: readonly string[];
  readonly missingControls: readonly string[];
}): A2AReviewerWorkerSynthesisDecision {
  if (input.driver.decision !== 'executed_bounded_local') {
    return 'blocked_driver_not_ready';
  }
  if (input.missingControls.length > 0) {
    return 'blocked_missing_synthesis_control';
  }
  if (
    input.controls.rawDetailExposure !== 'disabled'
    || input.controls.publicSurfaceImpact !== 'none'
    || input.controls.modelInvocation !== 'disabled'
    || input.controls.toolInvocation !== 'disabled'
    || input.controls.mcpInvocation !== 'disabled'
    || input.controls.hookInvocation !== 'disabled'
    || input.findings.some(finding => finding.exposesRawDetail === true)
  ) {
    return 'blocked_raw_detail_exposure';
  }
  if (input.driver.workerRecords.length > input.controls.workerBudget) {
    return 'blocked_worker_budget_mismatch';
  }
  if (input.boundaryGrantKinds.length > 0) {
    return 'blocked_boundary_conflict';
  }
  if (
    input.fingerprint
    && input.fingerprint.unchangedCount >= input.controls.unchangedFingerprintLimit
  ) {
    return 'stopped_repeated_fingerprint';
  }
  if (input.findings.some(finding => finding.classification === 'disagreed')) {
    return 'stopped_disagreement';
  }
  return 'ready_for_synthesis_report_only';
}

function synthesisStateFor(decision: A2AReviewerWorkerSynthesisDecision): A2AReviewerWorkerSynthesisSnapshot['synthesisState'] {
  if (decision === 'ready_for_synthesis_report_only') {
    return 'ready_for_report_only_synthesis';
  }
  if (decision === 'stopped_disagreement') {
    return 'targeted_question_required';
  }
  if (decision === 'stopped_repeated_fingerprint') {
    return 'stopped';
  }
  return 'not_started';
}

function targetedQuestionFor(
  decision: A2AReviewerWorkerSynthesisDecision,
  controls: A2AReviewerWorkerSynthesisControlsSnapshot,
): string | undefined {
  if (decision !== 'stopped_disagreement') {
    return undefined;
  }
  return `${controls.synthesisOwner} must ask one targeted question before continuing reviewer synthesis.`;
}

function stopReasonsFor(input: {
  readonly decision: A2AReviewerWorkerSynthesisDecision;
  readonly driver: A2AReviewerWorkerExecutionDriverSnapshot;
  readonly controls: A2AReviewerWorkerSynthesisControlsSnapshot;
  readonly findings: readonly A2AReviewerWorkerSynthesisFindingSnapshot[];
  readonly fingerprint?: A2AReviewerWorkerSynthesisFingerprintSnapshot;
  readonly boundaryGrantKinds: readonly string[];
  readonly missingControls: readonly string[];
}): readonly string[] {
  if (input.decision === 'blocked_driver_not_ready') {
    return [
      `driver_not_ready:${input.driver.decision}`,
      ...input.driver.stopReasons.map(reason => `driver_stop:${reason}`),
    ];
  }
  if (input.decision === 'blocked_missing_synthesis_control') {
    return input.missingControls;
  }
  if (input.decision === 'blocked_worker_budget_mismatch') {
    return [`worker_budget_mismatch:${input.controls.workerBudget}`];
  }
  if (input.decision === 'blocked_raw_detail_exposure') {
    return [
      `raw_detail_exposure:${input.controls.rawDetailExposure}`,
      `public_surface:${input.controls.publicSurfaceImpact}`,
      `model_invocation:${input.controls.modelInvocation}`,
      `tool_invocation:${input.controls.toolInvocation}`,
      `mcp_invocation:${input.controls.mcpInvocation}`,
      `hook_invocation:${input.controls.hookInvocation}`,
      ...input.findings
        .filter(finding => finding.exposesRawDetail === true)
        .map(finding => `finding_raw_detail:${finding.workerId}`),
    ];
  }
  if (input.decision === 'blocked_boundary_conflict') {
    return input.boundaryGrantKinds.map(kind => `synthesis_boundary_conflict:${kind}`);
  }
  if (input.decision === 'stopped_repeated_fingerprint') {
    return [
      `unchanged_decision_state:${input.fingerprint?.unchangedCount ?? 0}`,
      `unchanged_limit:${input.controls.unchangedFingerprintLimit}`,
    ];
  }
  if (input.decision === 'stopped_disagreement') {
    return input.findings
      .filter(finding => finding.classification === 'disagreed')
      .map(finding => `reviewer_disagreement:${finding.roleId}`);
  }
  return [];
}

function findingsFromDriver(
  driver: A2AReviewerWorkerExecutionDriverSnapshot,
): readonly A2AReviewerWorkerSynthesisFindingSnapshot[] {
  return driver.workerRecords.map(record => ({
    workerId: record.workerId,
    roleId: record.roleId,
    classification: 'accepted',
    exposesRawDetail: false,
  }));
}

function countFindings(findings: readonly A2AReviewerWorkerSynthesisFindingSnapshot[]) {
  return {
    accepted: findings.filter(finding => finding.classification === 'accepted').length,
    disagreed: findings.filter(finding => finding.classification === 'disagreed').length,
    unresolved: findings.filter(finding => finding.classification === 'unresolved').length,
  };
}

function missingControlReasons(
  controls: A2AReviewerWorkerSynthesisControlsSnapshot,
): readonly string[] {
  const reasons: string[] = [];
  if (controls.synthesisRoot.trim().length === 0) {
    reasons.push('synthesis_root_missing');
  }
  if (controls.synthesisOwner.trim().length === 0) {
    reasons.push('synthesis_owner_missing');
  }
  if (controls.aggregationRule.trim().length === 0) {
    reasons.push('aggregation_rule_missing');
  }
  if (controls.workerBudget <= 0) {
    reasons.push('worker_budget_missing');
  }
  if (controls.unchangedFingerprintLimit <= 0) {
    reasons.push('unchanged_fingerprint_limit_missing');
  }
  return uniqueStrings(reasons);
}

function cloneControls(
  controls: A2AReviewerWorkerSynthesisControlsSnapshot,
): A2AReviewerWorkerSynthesisControlsSnapshot {
  return {
    ...controls,
    allowedGrantKinds: [...controls.allowedGrantKinds],
  };
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}
