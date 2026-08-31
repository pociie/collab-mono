#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const {
  PATHS,
  computedDigest,
  derivedDecision,
  derivedPerspectiveState,
  sha256File,
} = require('./check_artifact_rsi_evaluation.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const OUTPUT = path.join(PACKAGE_ROOT, 'examples/artifact-rsi-evaluation.current.json');
const SUBJECT_REF =
  'artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/artifact-rsi-evaluation-governance.md';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function criterion(criterionId, state, evidenceRefs = [], limitations = []) {
  return { criterionId, state, evidenceRefs, limitations };
}

function perspective(perspectiveId, criterionResults) {
  const value = { perspectiveId, activated: true, criterionResults, state: 'partial' };
  value.state = derivedPerspectiveState(value);
  return value;
}

function unavailableObservation() {
  return {
    status: 'unavailable',
    value: null,
    numerator: null,
    denominator: null,
    windowRef: null,
    evidenceRefs: [],
  };
}

function unavailableMetric(semantic) {
  return {
    componentMetricId: semantic.componentMetricId,
    perspective: semantic.perspective,
    role: semantic.role,
    direction: semantic.direction,
    unit: semantic.unit,
    baseline: unavailableObservation(),
    candidate: unavailableObservation(),
    delta: { status: 'unavailable', absolute: null, relative: null, interval: null },
    evidenceLevel: 'E0',
    outcomeState: 'unavailable',
    acceptedOutcomeJoin: 'unavailable',
    countermetricRefs: semantic.countermetricIds,
    evidenceRefs: [],
    limitations: ['No representative baseline/candidate workload has been collected.'],
  };
}

function build() {
  const catalog = readJson(PATHS.catalog);
  const profileCatalog = readJson(PATHS.profileCatalog);
  const componentClass = 'contract_checker';
  const profile = profileCatalog.profiles.find(item => item.componentClass === componentClass);
  const planRef =
    'docs/plan/loop-architecture/artifact-rsi-evaluation/bounded-report-only-evaluation-system.md';
  const governanceRef = SUBJECT_REF;
  const researchRef =
    'artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/research-evidence.md';
  const catalogRef =
    'artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/vocabularies/artifact-rsi-evaluation-policy.json';

  const record = {
    kind: 'artifact-rsi-evaluation/v1',
    schemaVersion: 1,
    status: 'report_only_evaluation',
    authorityEffect: 'none',
    evaluationId: 'artifact-rsi-evaluation:current-contract-surface',
    revision: 1,
    subject: {
      artifactRef: SUBJECT_REF,
      artifactDigest: sha256File(path.join(REPO_ROOT, SUBJECT_REF)),
      componentClass,
      rsiProfileId: profile.profileId,
      operation: 'improve',
      baselineRevision: 'baseline:unavailable',
      candidateRevision: 'working-tree:2026-08-24',
      objectiveRef: planRef,
      acceptedOutcomeRef: null,
    },
    bindings: {
      evaluationCatalog: { ref: catalogRef, digest: sha256File(PATHS.catalog) },
      rsiProfileCatalog: {
        ref: catalog.rsiProfileCatalogRef,
        digest: sha256File(PATHS.profileCatalog),
      },
      operationalMetricCatalog: {
        ref: catalog.operationalMetricCatalogRef,
        digest: sha256File(PATHS.operationalCatalog),
      },
    },
    roleBindings: {
      criterionOwnerRef: 'role:artifact-rsi-criterion-owner',
      metricOwnerRef: 'role:artifact-rsi-metric-owner',
      evaluatorRef: 'role:artifact-rsi-evaluator',
      independentValidatorRef: 'role:artifact-rsi-independent-validator',
      decisionOwnerRef: 'role:artifact-rsi-decision-owner',
      acceptanceOwnerRef: 'role:artifact-rsi-acceptance-owner',
      effectOwnerRef: 'role:artifact-rsi-effect-owner',
    },
    measurementPlan: {
      designId: 'static_contract',
      populationRef: 'population:artifact-rsi-contract-surface',
      unitOfAnalysis: 'artifact_revision',
      baselineWindowRef: null,
      candidateWindowRef: null,
      workloadIdentityRef: null,
      environmentRef: 'environment:repository-static-contract',
      assignmentRef: null,
      baselineSampleSize: null,
      candidateSampleSize: null,
      independenceState: 'unavailable',
      missingnessState: 'partial',
      confounderRefs: ['confounder:no_historical_baseline', 'confounder:no_runtime_join'],
      claimCeiling: 'descriptive',
      stopConditionRefs: [
        'stop:missing-representative-baseline',
        'stop:guardrail-regression',
        'stop:accepted-outcome-unavailable',
      ],
      rollbackRef: null,
      frozenBeforeCandidate: true,
    },
    perspectiveEvaluations: [
      perspective('design', [
        criterion('requirement_traceability', 'supported', [planRef]),
        criterion('quality_scenario_realization', 'supported', [governanceRef]),
        criterion('interface_correspondence', 'supported', [catalogRef]),
        criterion('risk_and_tradeoff_record', 'supported', [researchRef]),
      ]),
      perspective('development', [
        criterion(
          'same_change_definition',
          'partial',
          [planRef],
          ['No independently classified historical baseline exists.'],
        ),
        criterion(
          'validation_and_regression',
          'partial',
          [governanceRef],
          ['The contract defines validation but has no field replay yet.'],
        ),
        criterion(
          'throughput_instability_separation',
          'unavailable',
          [],
          ['No comparable delivery population exists.'],
        ),
        criterion('activity_proxy_excluded', 'supported', [governanceRef]),
      ]),
      perspective('operation', [
        criterion('consumer_sli', 'unavailable', [], ['No runtime consumer SLI is bound.']),
        criterion(
          'runtime_outcome_join',
          'unavailable',
          [],
          ['No validation-to-acceptance-to-settlement join is bound.'],
        ),
        criterion(
          'recovery_and_settlement',
          'unavailable',
          [],
          ['No recovery workload has been replayed.'],
        ),
        criterion('field_feedback', 'unavailable', [], ['No field feedback is available.']),
      ]),
      perspective('optimization', [
        criterion(
          'eligible_set_only',
          'partial',
          [governanceRef],
          ['Eligibility is specified but no candidate population was observed.'],
        ),
        criterion('primary_and_guardrail_separation', 'supported', [catalogRef]),
        criterion('uncertainty_and_tail', 'supported', [researchRef]),
        criterion(
          'pareto_and_externality',
          'partial',
          [governanceRef],
          ['No measured Pareto comparison exists.'],
        ),
      ]),
      perspective('maintenance', [
        criterion(
          'semantic_consumer_closure',
          'partial',
          [governanceRef],
          ['The closure requirement exists but current consumer evidence is unavailable.'],
        ),
        criterion(
          'migration_and_rollback',
          'unavailable',
          [],
          ['No migration or rollback rehearsal is bound.'],
        ),
        criterion(
          'longitudinal_retained_benefit',
          'unavailable',
          [],
          ['No retained-benefit window exists.'],
        ),
        criterion(
          'maintenance_burden',
          'partial',
          [researchRef],
          ['The burden construct is defined but unmeasured.'],
        ),
      ]),
    ],
    metricEvaluations: catalog.componentMetricSemantics
      .filter(item => item.componentClass === componentClass)
      .map(unavailableMetric),
    decision: null,
    limitations: [
      'This record validates the evaluation contract surface, not a realized artifact improvement.',
      'Static evidence cannot establish comparative, causal, operational or retained-benefit claims.',
      'No execution, acceptance, promotion, retirement or removal authority is granted.',
    ],
    nextActions: [
      'Collect a frozen representative baseline and same-workload candidate window.',
      'Join validation, acceptance, consumer outcome, recovery and settlement evidence.',
      'Run independent shadow replay before any separate effect review.',
    ],
    integrity: {
      algorithm: 'sha256-canonical-json-without-integrity-digest/v1',
      digest: `sha256:${'0'.repeat(64)}`,
    },
  };
  record.decision = derivedDecision(record);
  record.integrity.digest = computedDigest(record);
  return record;
}

async function main() {
  const config = (await prettier.resolveConfig(OUTPUT)) || {};
  const output = await prettier.format(JSON.stringify(build()), {
    ...config,
    filepath: OUTPUT,
  });
  fs.writeFileSync(OUTPUT, output);
  process.stdout.write(`${path.relative(REPO_ROOT, OUTPUT)}\n`);
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { build };
