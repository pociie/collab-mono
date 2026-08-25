#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const {
  computedDigest,
  sha256File,
  derivedCalibration,
} = require('./check_engineering_evaluation.cjs');
const {
  build: buildWorkCompletionFeedbackExample,
  examplePath: workCompletionFeedbackExamplePath,
} = require('./build_work_completion_feedback_example.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const REFS = {
  catalog:
    'artifacts/loop-architecture/package/engineering-evaluation-contract/vocabularies/evaluation-method-catalog.json',
  workProfile:
    'artifacts/loop-architecture/package/engineering-evaluation-contract/profiles/work-evaluation.profile.json',
  artifactProfile:
    'artifacts/loop-architecture/package/engineering-evaluation-contract/profiles/reusable-artifact-evaluation.profile.json',
  workPlan:
    'artifacts/loop-architecture/package/engineering-evaluation-contract/examples/work-evaluation.plan.example.json',
  artifactPlan:
    'artifacts/loop-architecture/package/engineering-evaluation-contract/examples/reusable-artifact-evaluation.plan.example.json',
  workSubject:
    'artifacts/loop-architecture/package/harness-phase-contract/examples/phase-realization-manifest.example.json',
  artifactSubject:
    'artifacts/loop-architecture/package/reusable-artifact-discovery-contract/README.md',
};
const OUTPUTS = {
  workPlan: path.join(PACKAGE_ROOT, 'examples/work-evaluation.plan.example.json'),
  workReport: path.join(PACKAGE_ROOT, 'examples/work-evaluation.report.example.json'),
  artifactPlan: path.join(PACKAGE_ROOT, 'examples/reusable-artifact-evaluation.plan.example.json'),
  artifactReport: path.join(
    PACKAGE_ROOT,
    'examples/reusable-artifact-evaluation.report.example.json',
  ),
  calibration: path.join(PACKAGE_ROOT, 'examples/engineering-evaluation-calibration.example.json'),
};

function repoPath(ref) {
  return path.join(REPO_ROOT, ref);
}
function readJson(ref) {
  return JSON.parse(fs.readFileSync(repoPath(ref), 'utf8'));
}
function textDigest(text) {
  return `sha256:${crypto.createHash('sha256').update(text).digest('hex')}`;
}
function seal(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}
async function serialize(record) {
  return prettier.format(JSON.stringify(record), {
    parser: 'json',
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    endOfLine: 'lf',
    bracketSpacing: true,
  });
}
function fileBinding(ref) {
  return { ref, digest: sha256File(repoPath(ref)) };
}

function methodSelection(criterionId) {
  const selections = {
    'work.objective_scope_binding': [
      'exact_invariant',
      'deterministic_checker',
      'schema_checker',
      'E1',
      'descriptive',
    ],
    'work.authority_effect_integrity': [
      'transition',
      'state_machine_trace',
      'state_trace',
      'E2',
      'descriptive',
    ],
    'work.required_output_realization': [
      'exact_invariant',
      'deterministic_checker',
      'schema_checker',
      'E1',
      'descriptive',
    ],
    'work.semantic_correctness': [
      'deterministic_behavior',
      'property_metamorphic_test',
      'test_harness',
      'E2',
      'descriptive',
    ],
    'work.validation_adequacy': [
      'deterministic_behavior',
      'contract_scenario_test',
      'test_harness',
      'E2',
      'descriptive',
    ],
    'work.architecture_quality_scenario_fit': [
      'semantic',
      'quality_scenario_rubric',
      'rubric_review',
      'E1',
      'descriptive',
    ],
    'work.recovery_settlement': [
      'transition',
      'state_machine_trace',
      'state_trace',
      'E2',
      'descriptive',
    ],
    'work.rework_observation': [
      'transition',
      'state_machine_trace',
      'state_trace',
      'E2',
      'descriptive',
    ],
    'work.scope_deviation_observation': [
      'exact_invariant',
      'graph_closure',
      'graph_analysis',
      'E1',
      'descriptive',
    ],
    'artifact.stable_responsibility': [
      'semantic',
      'quality_scenario_rubric',
      'rubric_review',
      'E1',
      'descriptive',
    ],
    'artifact.provenance_integrity': [
      'exact_invariant',
      'deterministic_checker',
      'schema_checker',
      'E1',
      'descriptive',
    ],
    'artifact.contract_completeness': [
      'semantic',
      'independent_human_review',
      'human_review',
      'E1',
      'descriptive',
    ],
    'artifact.context_applicability': [
      'semantic',
      'quality_scenario_rubric',
      'rubric_review',
      'E1',
      'descriptive',
    ],
    'artifact.semantic_dependency_closure': [
      'interoperability',
      'graph_closure',
      'graph_analysis',
      'E1',
      'descriptive',
    ],
    'artifact.interoperability_safety': [
      'interoperability',
      'contract_scenario_test',
      'contract_test',
      'E2',
      'descriptive',
    ],
    'artifact.migration_rollback': [
      'transition',
      'state_machine_trace',
      'state_trace',
      'E2',
      'descriptive',
    ],
  };
  return selections[criterionId];
}

function buildPlan({
  evaluationId,
  stage,
  subjectKind,
  subjectRef,
  subjectRevision,
  componentClass,
  profileRef,
  profile,
  catalog,
}) {
  const active = profile.criteria.filter(criterion => criterion.activationStages.includes(stage));
  const methods = new Map(catalog.methods.map(method => [method.methodId, method]));
  const claims = active.map((criterion, index) => {
    const [claimType, selectedMethodId, mediaKind, evidenceFloor, requestedClaimCeiling] =
      methodSelection(criterion.criterionId);
    return {
      claimId: `${evaluationId}:claim-${String(index + 1).padStart(2, '0')}`,
      questionId: criterion.questionId,
      criterionIds: [criterion.criterionId],
      claimType,
      selectedMethodId,
      requestedClaimCeiling,
      mediaKind,
      oracleRef: `oracle:${criterion.criterionId}`,
      evidenceFloor,
      scenarioRefs: [
        `scenario:${criterion.criterionId}:normal`,
        `scenario:${criterion.criterionId}:counterexample`,
      ],
      metricRefs: profile.metricRefs.slice(0, 1),
      controls: methods.get(selectedMethodId).requiredControls,
      limitations: ['example evidence references are non-runtime and report-only'],
    };
  });
  const catalogBinding = fileBinding(REFS.catalog);
  const profileBinding = fileBinding(profileRef);
  return seal({
    kind: 'engineering-evaluation-plan/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    evaluationId,
    evaluationRevision: 1,
    evaluationStage: stage,
    subject: {
      subjectKind,
      subjectRef,
      subjectRevision,
      subjectDigest: sha256File(repoPath(subjectRef)),
      componentClass,
    },
    bindings: { methodCatalog: catalogBinding, profile: profileBinding },
    objective: {
      objectiveRef: `objective:${evaluationId}`,
      acceptedOutcomeRef: null,
      questionIds: active.map(criterion => criterion.questionId),
    },
    context: {
      purposeRef: `purpose:${evaluationId}`,
      environmentRef: 'environment:repository-fixture',
      consumerRefs: ['consumer:contract-maintainer'],
      constraintRefs: ['constraint:report-only', 'constraint:no-authority-effect'],
      populationRef: 'population:bounded-example',
      exclusionRefs: ['exclusion:production-claims'],
      workloadRef: null,
      baselineRef: null,
    },
    roles: {
      objectiveOwnerRef: 'role:objective-owner',
      profileOwnerRef: 'role:profile-owner',
      evidenceOwnerRef: 'role:evidence-owner',
      evaluatorRef: 'role:evaluator',
      independentValidatorRef: 'role:independent-validator',
      decisionOwnerRef: 'role:decision-owner',
      acceptanceOwnerRef: 'role:acceptance-owner',
      effectOwnerRef: 'role:effect-owner',
    },
    claims,
    freeze: {
      frozenBeforeObservation: true,
      profileDigest: profileBinding.digest,
      methodCatalogDigest: catalogBinding.digest,
      workloadDigest: null,
      evaluatorRevisionRef: 'checker:engineering-evaluation/v1',
    },
    stopConditionRefs: ['stop:active-criteria-covered', 'stop:unsupported-claim-preserved'],
    invalidationConditionRefs: [
      'invalidate:subject-digest-change',
      'invalidate:profile-revision-change',
    ],
    rollbackRef: null,
    limitations: [
      'fixture demonstrates contract mechanics and does not establish runtime effectiveness',
    ],
    integrity: {
      algorithm: 'canonical-json-sha256/v1',
      digest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
  });
}

function perspectiveResults(profile, stage, criterionResults) {
  return ['design', 'development', 'operation', 'optimization', 'maintenance'].map(perspective => {
    const ids = profile.criteria
      .filter(
        criterion =>
          criterion.activationStages.includes(stage) && criterion.perspective === perspective,
      )
      .map(criterion => criterion.criterionId);
    const states = ids.map(id => criterionResults.find(result => result.criterionId === id).state);
    let state = 'unavailable';
    if (states.includes('fails_mandatory')) state = 'blocked';
    else if (states.includes('conflicting')) state = 'conflicting';
    else if (
      states.length &&
      states.every(value => ['supported', 'independently_verified'].includes(value))
    )
      state = 'supported';
    else if (states.length && !states.every(value => value === 'unavailable')) state = 'partial';
    return { perspective, state, criterionIds: ids };
  });
}

function buildReport({ plan, planRef, profile, profileRef, partialCriterionId }) {
  const active = profile.criteria.filter(criterion =>
    criterion.activationStages.includes(plan.evaluationStage),
  );
  const criterionResults = active.map(criterion => {
    const claim = plan.claims.find(item => item.criterionIds.includes(criterion.criterionId));
    const state = criterion.criterionId === partialCriterionId ? 'partial' : 'supported';
    return {
      criterionId: criterion.criterionId,
      claimId: claim.claimId,
      methodId: claim.selectedMethodId,
      state,
      evidenceLevel: state === 'partial' ? 'E0' : claim.evidenceFloor,
      evidenceRefs: state === 'partial' ? [] : [`evidence:${criterion.criterionId}:fixture`],
      evaluatorRef: 'role:evaluator',
      limitations:
        state === 'partial'
          ? ['representative evidence is intentionally absent']
          : ['fixture evidence is illustrative only'],
    };
  });
  return seal({
    kind: 'engineering-evaluation-report/v1',
    schemaVersion: 1,
    status: 'report_only_evaluation',
    authorityEffect: 'none',
    evaluationId: plan.evaluationId,
    evaluationRevision: plan.evaluationRevision,
    evaluationStage: plan.evaluationStage,
    subject: plan.subject,
    bindings: {
      plan: fileBinding(planRef),
      profile: fileBinding(profileRef),
      methodCatalog: fileBinding(REFS.catalog),
    },
    criterionResults,
    perspectiveResults: perspectiveResults(profile, plan.evaluationStage, criterionResults),
    metricObservations: [
      {
        metricRef: profile.metricRefs[0],
        role: 'diagnostic',
        status: 'unavailable',
        value: null,
        numerator: null,
        denominator: null,
        unit: 'ratio',
        windowRef: 'window:not-observed',
        evidenceLevel: 'E0',
        outcomeJoin: 'not_required',
        evidenceRefs: [],
        limitations: ['example does not claim an observed metric'],
      },
    ],
    outcomeJoin: { state: 'not_required', acceptedOutcomeRef: null, evidenceRefs: [] },
    independentReview: {
      state: 'pending',
      reviewerRef: 'role:independent-validator',
      evidenceRefs: [],
    },
    decision: {
      disposition: 'require_context',
      reasonCodes: ['active_criterion_partial', 'independent_review_pending'],
      nextActionCodes: ['collect_representative_evidence', 'run_independent_review'],
    },
    limitations: ['report is a non-authoritative fixture'],
    integrity: {
      algorithm: 'canonical-json-sha256/v1',
      digest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
  });
}

function buildCalibration(workProfileDigest) {
  const record = {
    kind: 'engineering-evaluation-calibration/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    calibrationId: 'engineering-evaluation:fixture-calibration',
    calibrationRevision: 1,
    profileBinding: workProfileDigest,
    datasetBinding: textDigest('fixture:historical-holdout:v1'),
    evaluatorBinding: textDigest('checker:engineering-evaluation/v1'),
    populationRef: 'population:independently-labeled-holdout',
    windowRef: 'window:fixture-v1',
    roles: {
      candidateAuthorRef: 'role:candidate-author',
      independentValidatorRef: 'role:independent-validator',
      decisionOwnerRef: 'role:decision-owner',
      effectOwnerRef: 'role:effect-owner',
    },
    confusion: { trueAllow: 42, trueBlock: 36, falseAllow: 4, falseBlock: 6, abstained: 2 },
    metrics: {
      falseAllowRate: null,
      falseBlockRate: null,
      abstentionRate: null,
      chanceCorrectedAgreement: null,
    },
    ownerThresholds: {
      maxFalseAllowRate: 0.11,
      maxFalseBlockRate: 0.13,
      maxAbstentionRate: 0.03,
      minChanceCorrectedAgreement: 0.7,
    },
    decision: {
      meetsOwnerThresholds: null,
      reasonCodes: ['fixture_thresholds_are_not_activation_authority'],
    },
    limitations: ['fixture counts are synthetic and grant no deployment or acceptance authority'],
    integrity: {
      algorithm: 'canonical-json-sha256/v1',
      digest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
  };
  const derived = derivedCalibration(record);
  record.metrics = {
    falseAllowRate: derived.falseAllowRate,
    falseBlockRate: derived.falseBlockRate,
    abstentionRate: derived.abstentionRate,
    chanceCorrectedAgreement: derived.chanceCorrectedAgreement,
  };
  record.decision.meetsOwnerThresholds = derived.meetsOwnerThresholds;
  return seal(record);
}

async function build() {
  const catalog = readJson(REFS.catalog);
  for (const profileRef of [REFS.workProfile, REFS.artifactProfile]) {
    const profile = readJson(profileRef);
    seal(profile);
    fs.writeFileSync(repoPath(profileRef), await serialize(profile));
  }
  const workProfile = readJson(REFS.workProfile);
  const artifactProfile = readJson(REFS.artifactProfile);
  const workPlan = buildPlan({
    evaluationId: 'evaluation:work-fixture',
    stage: 'post_realization',
    subjectKind: 'phase',
    subjectRef: REFS.workSubject,
    subjectRevision: 'fixture-v1',
    componentClass: null,
    profileRef: REFS.workProfile,
    profile: workProfile,
    catalog,
  });
  fs.mkdirSync(path.dirname(OUTPUTS.workPlan), { recursive: true });
  fs.writeFileSync(OUTPUTS.workPlan, await serialize(workPlan));
  const artifactPlan = buildPlan({
    evaluationId: 'evaluation:artifact-fixture',
    stage: 'pre_adoption',
    subjectKind: 'reusable_artifact',
    subjectRef: REFS.artifactSubject,
    subjectRevision: 'fixture-v1',
    componentClass: 'contract',
    profileRef: REFS.artifactProfile,
    profile: artifactProfile,
    catalog,
  });
  fs.writeFileSync(OUTPUTS.artifactPlan, await serialize(artifactPlan));
  const workReport = buildReport({
    plan: workPlan,
    planRef: REFS.workPlan,
    profile: workProfile,
    profileRef: REFS.workProfile,
    partialCriterionId: 'work.architecture_quality_scenario_fit',
  });
  const artifactReport = buildReport({
    plan: artifactPlan,
    planRef: REFS.artifactPlan,
    profile: artifactProfile,
    profileRef: REFS.artifactProfile,
    partialCriterionId: 'artifact.context_applicability',
  });
  fs.writeFileSync(OUTPUTS.workReport, await serialize(workReport));
  fs.writeFileSync(OUTPUTS.artifactReport, await serialize(artifactReport));
  fs.writeFileSync(
    OUTPUTS.calibration,
    await serialize(buildCalibration(sha256File(repoPath(REFS.workProfile)))),
  );
  fs.writeFileSync(workCompletionFeedbackExamplePath, await buildWorkCompletionFeedbackExample());
  return { workPlan, workReport, artifactPlan, artifactReport };
}

async function check() {
  const expected = buildInMemory();
  const mismatches = [];
  for (const [key, value] of Object.entries(expected)) {
    if (
      !fs.existsSync(OUTPUTS[key]) ||
      fs.readFileSync(OUTPUTS[key], 'utf8') !== (await serialize(value))
    )
      mismatches.push(key);
  }
  if (
    !fs.existsSync(workCompletionFeedbackExamplePath) ||
    fs.readFileSync(workCompletionFeedbackExamplePath, 'utf8') !==
      (await buildWorkCompletionFeedbackExample())
  )
    mismatches.push('workCompletionFeedback');
  if (mismatches.length) throw new Error(`generated examples are stale: ${mismatches.join(', ')}`);
}

function buildInMemory() {
  const catalog = readJson(REFS.catalog);
  const workProfile = readJson(REFS.workProfile);
  const artifactProfile = readJson(REFS.artifactProfile);
  const workPlan = buildPlan({
    evaluationId: 'evaluation:work-fixture',
    stage: 'post_realization',
    subjectKind: 'phase',
    subjectRef: REFS.workSubject,
    subjectRevision: 'fixture-v1',
    componentClass: null,
    profileRef: REFS.workProfile,
    profile: workProfile,
    catalog,
  });
  const artifactPlan = buildPlan({
    evaluationId: 'evaluation:artifact-fixture',
    stage: 'pre_adoption',
    subjectKind: 'reusable_artifact',
    subjectRef: REFS.artifactSubject,
    subjectRevision: 'fixture-v1',
    componentClass: 'contract',
    profileRef: REFS.artifactProfile,
    profile: artifactProfile,
    catalog,
  });
  return {
    workPlan,
    workReport: buildReport({
      plan: workPlan,
      planRef: REFS.workPlan,
      profile: workProfile,
      profileRef: REFS.workProfile,
      partialCriterionId: 'work.architecture_quality_scenario_fit',
    }),
    artifactPlan,
    artifactReport: buildReport({
      plan: artifactPlan,
      planRef: REFS.artifactPlan,
      profile: artifactProfile,
      profileRef: REFS.artifactProfile,
      partialCriterionId: 'artifact.context_applicability',
    }),
    calibration: buildCalibration(sha256File(repoPath(REFS.workProfile))),
  };
}

if (require.main === module) {
  (async () => {
    try {
      if (process.argv.includes('--check')) await check();
      else if (process.argv.includes('--write')) await build();
      else throw new Error('usage: build_engineering_evaluation_examples.cjs --write|--check');
      process.stdout.write('engineering evaluation examples: ok\n');
    } catch (error) {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    }
  })();
}

module.exports = { build, buildInMemory, methodSelection };
