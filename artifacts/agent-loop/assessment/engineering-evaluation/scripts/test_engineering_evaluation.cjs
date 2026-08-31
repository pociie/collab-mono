#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  PATHS,
  readJson,
  computedDigest,
  evaluateBundle,
  planFindings,
  reportFindings,
  calibrationFindings,
} = require('./check_engineering_evaluation.cjs');

function seal(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}
function ids(findings) {
  return new Set(findings.map(finding => finding.id));
}
function bundle(family = 'work') {
  if (family === 'work') {
    return {
      profile: readJson(PATHS.workProfile),
      plan: readJson(PATHS.workPlan),
      report: readJson(PATHS.workReport),
      catalog: readJson(PATHS.catalog),
    };
  }
  if (family === 'loop_architecture') {
    return {
      profile: readJson(PATHS.loopArchitectureProfile),
      plan: readJson(PATHS.loopArchitecturePlan),
      report: readJson(PATHS.loopArchitectureReport),
      catalog: readJson(PATHS.catalog),
    };
  }
  return {
    profile: readJson(PATHS.artifactProfile),
    plan: readJson(PATHS.artifactPlan),
    report: readJson(PATHS.artifactReport),
    catalog: readJson(PATHS.catalog),
  };
}

test('work and reusable-artifact examples are valid and preserve context requests', () => {
  for (const family of ['work', 'artifact']) {
    const current = bundle(family);
    assert.deepEqual(evaluateBundle(current), []);
    assert.equal(current.report.decision.disposition, 'require_context');
  }
});

test('loop-architecture realizability example requires context for unavailable representative evidence', () => {
  const current = bundle('loop_architecture');
  assert.deepEqual(evaluateBundle(current), []);
  assert.equal(current.report.decision.disposition, 'require_context');
  assert(
    current.report.criterionResults.some(
      result =>
        result.criterionId === 'loop_architecture.representative_prompt_validation' &&
        result.state === 'unavailable',
    ),
  );
});

test('closed schema and anti-aggregation scan reject unknown and score fields', () => {
  const current = bundle();
  current.plan.unexpected = true;
  current.plan.aggregateScore = 0.99;
  seal(current.plan);
  const findings = planFindings(current.plan, current.profile, current.catalog);
  assert(ids(findings).has('plan_schema'));
  assert(ids(findings).has('aggregate_score_prohibited'));
});

test('stale subject binding is rejected', () => {
  const current = bundle();
  current.plan.subject.subjectDigest = `sha256:${'1'.repeat(64)}`;
  seal(current.plan);
  assert(
    ids(planFindings(current.plan, current.profile, current.catalog)).has(
      'subject_digest_mismatch',
    ),
  );
});

test('method compatibility, claim ceiling, and required controls are enforced', () => {
  const current = bundle();
  current.plan.claims[0].claimType = 'causal';
  current.plan.claims[0].requestedClaimCeiling = 'causal';
  current.plan.claims[0].controls = [];
  seal(current.plan);
  const findingIds = ids(planFindings(current.plan, current.profile, current.catalog));
  assert(findingIds.has('method_claim_incompatible'));
  assert(findingIds.has('method_ceiling_overclaim'));
  assert(findingIds.has('required_control_missing'));
});

test('all active criteria must be covered once', () => {
  const current = bundle();
  current.plan.claims.pop();
  seal(current.plan);
  assert(
    ids(planFindings(current.plan, current.profile, current.catalog)).has('criterion_coverage'),
  );
});

test('evaluation, validation, decision, acceptance, and effect owners cannot collapse', () => {
  const current = bundle();
  current.plan.roles.effectOwnerRef = current.plan.roles.evaluatorRef;
  seal(current.plan);
  assert(ids(planFindings(current.plan, current.profile, current.catalog)).has('role_separation'));
});

test('a mandatory failure blocks despite favorable remaining criteria', () => {
  const current = bundle();
  const target = current.report.criterionResults.find(
    result => result.criterionId === 'work.objective_scope_binding',
  );
  target.state = 'fails_mandatory';
  current.report.perspectiveResults.find(result => result.perspective === 'design').state =
    'blocked';
  current.report.decision.disposition = 'blocked';
  seal(current.report);
  assert(
    !ids(reportFindings(current.report, current.plan, current.profile, current.catalog)).has(
      'decision_mismatch',
    ),
  );
});

test('negative-transfer guard is non-compensatory when activated', () => {
  const current = bundle('artifact');
  const profile = structuredClone(current.profile);
  const criterion = profile.criteria.find(
    item => item.criterionId === 'artifact.context_applicability',
  );
  criterion.criterionId = 'artifact.negative_transfer_guard';
  const claim = current.plan.claims.find(item =>
    item.criterionIds.includes('artifact.context_applicability'),
  );
  claim.criterionIds = ['artifact.negative_transfer_guard'];
  const result = current.report.criterionResults.find(
    item => item.criterionId === 'artifact.context_applicability',
  );
  result.criterionId = 'artifact.negative_transfer_guard';
  result.state = 'fails_mandatory';
  current.report.perspectiveResults.find(item => item.perspective === 'design').criterionIds = [
    'artifact.stable_responsibility',
    'artifact.negative_transfer_guard',
  ];
  current.report.perspectiveResults.find(item => item.perspective === 'design').state = 'blocked';
  current.report.decision.disposition = 'blocked';
  seal(current.plan);
  seal(current.report);
  assert(
    !ids(reportFindings(current.report, current.plan, profile, current.catalog)).has(
      'decision_mismatch',
    ),
  );
});

test('observed metrics need evidence and a positive denominator', () => {
  const current = bundle();
  current.report.metricObservations[0] = {
    metricRef: current.profile.metricRefs[0],
    role: 'diagnostic',
    status: 'observed',
    value: 1,
    numerator: 1,
    denominator: 0,
    unit: 'ratio',
    windowRef: 'window:fixture',
    evidenceLevel: 'E1',
    outcomeJoin: 'not_required',
    evidenceRefs: ['evidence:metric'],
    limitations: [],
  };
  seal(current.report);
  assert(
    ids(reportFindings(current.report, current.plan, current.profile, current.catalog)).has(
      'metric_zero_denominator',
    ),
  );
});

test('the checker derives rather than trusts the disposition', () => {
  const current = bundle();
  current.report.decision.disposition = 'eligible_report_only';
  seal(current.report);
  assert(
    ids(reportFindings(current.report, current.plan, current.profile, current.catalog)).has(
      'decision_mismatch',
    ),
  );
});

test('calibration arithmetic and role separation are derived', () => {
  const calibration = readJson(PATHS.calibration);
  assert.deepEqual(calibrationFindings(calibration), []);
  calibration.metrics.falseAllowRate = 0;
  calibration.roles.effectOwnerRef = calibration.roles.candidateAuthorRef;
  seal(calibration);
  const findingIds = ids(calibrationFindings(calibration));
  assert(findingIds.has('calibration_metric_mismatch'));
  assert(findingIds.has('calibration_role_separation'));
});

test('zero-denominator calibration remains unavailable', () => {
  const calibration = readJson(PATHS.calibration);
  calibration.confusion = {
    trueAllow: 0,
    trueBlock: 0,
    falseAllow: 0,
    falseBlock: 0,
    abstained: 0,
  };
  calibration.metrics = {
    falseAllowRate: null,
    falseBlockRate: null,
    abstentionRate: null,
    chanceCorrectedAgreement: null,
  };
  calibration.decision.meetsOwnerThresholds = null;
  seal(calibration);
  assert.deepEqual(calibrationFindings(calibration), []);
});

test('canonical integrity protects every reusable record', () => {
  const current = bundle();
  current.report.limitations.push('tampered after sealing');
  assert(
    ids(reportFindings(current.report, current.plan, current.profile, current.catalog)).has(
      'integrity_digest_mismatch',
    ),
  );
});

// Keep the package's central test entrypoint complete without adding a second
// registry-owned execution surface.
require('./test_work_completion_feedback.cjs');
