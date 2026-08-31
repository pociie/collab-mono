#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  containsAbsoluteLocalLocator,
} = require('../../../../assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const SCHEMA = loadJson(path.join(PACKAGE, 'schemas/six-mode-follow-up-loop-routing.schema.json'));
const CATALOG = loadJson(path.join(PACKAGE, 'vocabularies/follow-up-loop-goal-policy.json'));
const RUBRIC_BINDINGS = {
  rubric: {
    ref: 'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/engineering-rubric-definition.json',
    path: path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/engineering-rubric-definition.json',
    ),
  },
  profile: {
    ref: 'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/profiles/six-mode-follow-up.profile.json',
    path: path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/profiles/six-mode-follow-up.profile.json',
    ),
  },
  assessment: {
    ref: 'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessment.example.json',
    path: path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessment.example.json',
    ),
  },
  promptContract: {
    ref: 'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessor-prompt-contract.example.json',
    path: path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessor-prompt-contract.example.json',
    ),
  },
};
const GOALS = new Map(CATALOG.goals.map(goal => [goal.id, goal]));
const TERMINAL_FINGERPRINTS = new Set(['answered', 'declined', 'deferred', 'exhausted']);
const SENSITIVE_KEYS = new Set([
  'rawprompt',
  'questionbody',
  'answerbody',
  'transcript',
  'privatereasoning',
  'credential',
  'userid',
  'username',
  'runtimehandle',
  'terminalhandle',
  'sessionhandle',
  'replayableauthority',
]);

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function activeGaps(record) {
  return (record.gaps || []).filter(gap => !TERMINAL_FINGERPRINTS.has(gap.fingerprintState));
}

function deriveDecision(record) {
  const rubric = record.rubricAssessment || {};
  const source = record.sourceLoop || {};
  const gaps = record.gaps || [];
  const active = activeGaps(record);
  const goals = [...new Set(active.map(gap => gap.goalId))].sort();
  const result = (outcome, reasonCode, nextActionCode, requiresHumanDecision = false) => ({
    outcome,
    reasonCodes: [reasonCode],
    selectedGoalIds: outcome === 'select_hitl_feedback_loop' ? goals : [],
    selectedLoopRef: outcome === 'select_hitl_feedback_loop' ? CATALOG.selectedLoopRef : null,
    selectedPlanRef: outcome === 'select_hitl_feedback_loop' ? CATALOG.selectedPlanRef : null,
    requiresHumanDecision,
    allowedTaskKinds: [],
    successorActivation: 'none',
    nextActionCode,
  });

  if (rubric.valid !== true || rubric.outcome !== 'eligible_for_separate_selection') {
    return result(
      'require_context',
      'engineering_rubric_not_eligible',
      'resolve_exact_rubric_assessment',
    );
  }

  if (source.state !== 'completed') {
    return result(
      'hold_predecessor',
      'source_loop_not_completed',
      'wait_for_source_loop_completion',
    );
  }
  if (
    !['accepted', 'not_required'].includes(source.acceptanceState) ||
    source.settlementState !== 'settled'
  ) {
    return result(
      'hold_settlement',
      'source_loop_not_accepted_or_settled',
      'reconcile_acceptance_and_settlement',
    );
  }
  if (source.declaredSuccessor === 'named') {
    return result(
      'use_declared_successor',
      'source_loop_declares_successor',
      'use_declared_direct_successor',
    );
  }
  if (record.selectionBoundary?.runtimeChangeRequested) {
    return result(
      'separate_runtime_plan',
      'runtime_change_requires_separate_plan',
      'prepare_separately_selected_runtime_plan',
      true,
    );
  }
  if (gaps.length === 0) {
    return result('no_follow_up', 'no_open_gap', 'close_without_follow_up');
  }
  if (gaps.some(gap => gap.materiality === 'non_compensatory_safety')) {
    return result(
      'block_safety',
      'non_compensatory_safety_blocker',
      'retain_safety_block_and_request_owner_resolution',
      true,
    );
  }
  if (active.length === 0) {
    return result(
      'stop_unchanged_fingerprint',
      'no_materially_changed_gap',
      'do_not_repeat_equivalent_follow_up',
    );
  }
  if (
    active.some(
      gap =>
        gap.ownerClass === 'technical_evidence_owner' || gap.discoverability === 'local_technical',
    )
  ) {
    return result(
      'investigate_technical_gap',
      'technical_evidence_first',
      'resolve_local_technical_evidence',
    );
  }
  if (
    active.some(
      gap =>
        gap.ownerClass === 'external_evidence_owner' || gap.discoverability === 'external_pending',
    )
  ) {
    return result(
      'await_external_evidence',
      'external_evidence_pending',
      'record_owner_and_wake_condition',
    );
  }
  if (
    active.some(
      gap =>
        ['policy_value', 'material_replan'].includes(gap.materiality) ||
        ['policy_decision_owner', 'acceptance_owner'].includes(gap.ownerClass),
    )
  ) {
    return result(
      'require_material_hitl',
      'material_human_decision_required',
      'obtain_digest_bound_material_decision',
      true,
    );
  }

  const privacy = record.privacyReadiness || {};
  const privacyReady =
    privacy.state === 'ready' &&
    privacy.collectionPurposeReady === true &&
    privacy.noticeReady === true &&
    privacy.recourseReady === true;
  const boundedUserGaps = active.every(
    gap =>
      gap.ownerClass === 'user_intent_owner' &&
      gap.discoverability === 'user_only' &&
      gap.expectedCandidateSurface !== 'none',
  );
  if (boundedUserGaps && privacyReady) {
    return result(
      'select_hitl_feedback_loop',
      'eligible_user_owned_gap',
      'obtain_plan_selection_and_readiness',
      true,
    );
  }
  return result(
    'require_context',
    'follow_up_context_incomplete',
    'classify_gap_owner_purpose_and_privacy',
  );
}

function walkPrivacy(value, findings, currentKey = '') {
  if (Array.isArray(value)) {
    value.forEach(item => walkPrivacy(item, findings, currentKey));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const normalized = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (SENSITIVE_KEYS.has(normalized)) {
        findings.push(
          issue('sensitive_field', `tracked sensitive field is prohibited: ${key}`, key),
        );
      }
      walkPrivacy(item, findings, key);
    }
    return;
  }
  if (typeof value === 'string' && containsAbsoluteLocalLocator(value, currentKey)) {
    findings.push(
      issue(
        'absolute_local_path',
        'tracked routing evidence must not contain absolute local locators',
        currentKey,
      ),
    );
  }
}

function semanticFindings(record) {
  const findings = [];
  const rubricAssessment = record.rubricAssessment || {};
  for (const [name, binding] of Object.entries(RUBRIC_BINDINGS)) {
    const refField = `${name}Ref`;
    const digestField = `${name}Digest`;
    const source = loadJson(binding.path);
    if (
      rubricAssessment[refField] !== binding.ref ||
      rubricAssessment[digestField] !== computedDigest(source)
    ) {
      findings.push(
        issue(
          'rubric_binding_mismatch',
          `${refField}/${digestField} must match the canonical generic rubric contract`,
          `rubricAssessment.${refField}`,
        ),
      );
    }
  }
  const assessment = loadJson(RUBRIC_BINDINGS.assessment.path);
  for (const [assessmentField, routerField] of [
    ['rubricRef', 'rubricRef'],
    ['rubricDigest', 'rubricDigest'],
    ['profileRef', 'profileRef'],
    ['profileDigest', 'profileDigest'],
    ['promptContractRef', 'promptContractRef'],
    ['promptContractDigest', 'promptContractDigest'],
  ]) {
    if (assessment.bindings?.[assessmentField] !== rubricAssessment[routerField]) {
      findings.push(
        issue(
          'rubric_cross_contract_drift',
          `${routerField} must match the canonical assessment binding`,
          `rubricAssessment.${routerField}`,
        ),
      );
    }
  }
  const gaps = record.gaps || [];
  const goalClassification = record.goalClassification || {};
  const gapIds = gaps.map(gap => gap.gapId);
  if (new Set(gapIds).size !== gapIds.length) {
    findings.push(issue('duplicate_gap_id', 'gap ids must be unique'));
  }

  const gapGoalIds = [...new Set(gaps.map(gap => gap.goalId))].sort();
  const impactedGoalIds = [...new Set(goalClassification.impactedGoalIds || [])].sort();
  if (JSON.stringify(gapGoalIds) !== JSON.stringify(impactedGoalIds)) {
    findings.push(
      issue(
        'impacted_goal_mismatch',
        'impacted goal ids must equal the goal ids represented by gaps',
      ),
    );
  }
  if (gaps.length === 0 && goalClassification.primaryGoalId !== null) {
    findings.push(
      issue('primary_goal_without_gap', 'a no-gap record must not declare a primary goal'),
    );
  }
  if (gaps.length > 0 && !impactedGoalIds.includes(goalClassification.primaryGoalId)) {
    findings.push(
      issue('primary_goal_not_impacted', 'primary goal must be present in impacted goal ids'),
    );
  }

  for (const gap of gaps) {
    const goal = GOALS.get(gap.goalId);
    if (!goal) continue;
    if (!goal.eligibleTargets.includes(gap.targetClass)) {
      findings.push(
        issue(
          'goal_target_mismatch',
          `${gap.targetClass} is not eligible for ${gap.goalId}`,
          gap.gapId,
        ),
      );
    }
    if (!goal.candidateSurfaces.includes(gap.expectedCandidateSurface)) {
      findings.push(
        issue(
          'goal_candidate_surface_mismatch',
          `${gap.expectedCandidateSurface} is not eligible for ${gap.goalId}`,
          gap.gapId,
        ),
      );
    }
    if (!(gap.validationFamilyIds || []).length) {
      findings.push(
        issue('validation_family_missing', 'each gap requires validation families', gap.gapId),
      );
    } else {
      const unknownFamilies = gap.validationFamilyIds.filter(
        family => !goal.validationFamilies.includes(family),
      );
      if (unknownFamilies.length) {
        findings.push(
          issue(
            'goal_validation_family_mismatch',
            `validation families are not owned by ${gap.goalId}: ${unknownFamilies.join(', ')}`,
            gap.gapId,
          ),
        );
      }
    }
  }

  const source = record.sourceLoop || {};
  if (source.state === 'completed' && !source.completionDecisionRef) {
    findings.push(
      issue(
        'completed_source_without_decision',
        'completed source loop requires a completion decision ref',
      ),
    );
  }
  if (source.settlementState === 'settled' && !source.settlementRef) {
    findings.push(
      issue('settled_source_without_receipt', 'settled source loop requires a settlement ref'),
    );
  }
  if (source.declaredSuccessor === 'named' && !source.declaredSuccessorRef) {
    findings.push(issue('named_successor_without_ref', 'named direct successor requires a ref'));
  }
  if (source.declaredSuccessor === 'none' && source.declaredSuccessorRef) {
    findings.push(
      issue(
        'unexpected_successor_ref',
        'source loop with no successor must not carry a successor ref',
      ),
    );
  }

  const expected = deriveDecision(record);
  const actual = record.decision || {};
  for (const key of [
    'outcome',
    'selectedLoopRef',
    'selectedPlanRef',
    'requiresHumanDecision',
    'successorActivation',
    'nextActionCode',
  ]) {
    if (actual[key] !== expected[key]) {
      findings.push(
        issue(
          'decision_mismatch',
          `${key} must be ${JSON.stringify(expected[key])}`,
          `decision.${key}`,
        ),
      );
    }
  }
  for (const key of ['reasonCodes', 'selectedGoalIds', 'allowedTaskKinds']) {
    if (
      JSON.stringify([...(actual[key] || [])].sort()) !== JSON.stringify([...expected[key]].sort())
    ) {
      findings.push(
        issue(
          'decision_mismatch',
          `${key} does not match deterministic routing`,
          `decision.${key}`,
        ),
      );
    }
  }

  const boundary = record.selectionBoundary || {};
  const selected = expected.outcome === 'select_hitl_feedback_loop';
  const expectedLoopCandidate = selected ? CATALOG.selectedLoopRef : null;
  const expectedPlanCandidate = selected ? CATALOG.selectedPlanRef : null;
  if (boundary.selectedLoopCandidateRef !== expectedLoopCandidate) {
    findings.push(
      issue(
        'selection_candidate_mismatch',
        'selected loop candidate ref must match the deterministic outcome',
        'selectionBoundary.selectedLoopCandidateRef',
      ),
    );
  }
  if (boundary.selectedPlanCandidateRef !== expectedPlanCandidate) {
    findings.push(
      issue(
        'selection_candidate_mismatch',
        'selected plan candidate ref must match the deterministic outcome',
        'selectionBoundary.selectedPlanCandidateRef',
      ),
    );
  }

  walkPrivacy(record, findings);
  return findings;
}

function checkRouting(record) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    for (const error of validate.errors || []) {
      findings.push(issue('schema', `${error.instancePath || '/'} ${error.message}`));
    }
  }
  findings.push(...semanticFindings(record));
  if (record.integrity?.digest !== computedDigest(record)) {
    findings.push(
      issue('integrity_digest_mismatch', 'integrity digest does not match canonical record'),
    );
  }
  return findings;
}

function parseArgs(argv) {
  const result = { input: null, pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--input') result.input = argv[++index];
    else if (value === '--pretty') result.pretty = true;
    else throw new Error(`unknown argument: ${value}`);
  }
  if (!result.input) throw new Error('--input is required');
  return result;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const record = loadJson(path.resolve(args.input));
  const findings = checkRouting(record);
  const report = {
    schemaVersion: 'six-mode-follow-up-loop-routing-report/v1',
    status: 'report_only',
    acceptedAsEvidence: findings.length === 0,
    decisionId: record.decisionId,
    recordDigest: record.integrity?.digest,
    outcome: record.decision?.outcome,
    findings,
    limitations: [
      'no proof of source truth, user ownership, plan selection, readiness, successor activation, execution, acceptance, or settlement',
    ],
  };
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { checkRouting, computedDigest, deriveDecision, semanticFindings };
