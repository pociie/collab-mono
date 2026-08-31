#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-representative-calibration-plan.schema.json'),
    'utf8',
  ),
);

const DOMAINS = ['hitl', 'optimization', 'gate'];
const REQUIRED_MEASURES = [
  'measure:false-allow-rate',
  'measure:false-block-rate',
  'measure:decision-and-gate-latency-distribution',
  'measure:oldest-pending-and-human-load',
  'measure:accepted-outcome-attribution-coverage',
  'measure:recovery-and-partial-effect-reconciliation',
];
const REQUIRED_TAIL_SIGNALS = ['p50', 'p95', 'p99', 'max', 'oldest_pending', 'queue_depth'];
const REQUIRED_LITERACY_DIMENSIONS = [
  'human_centered_context',
  'ai_ethics_and_governance',
  'ai_techniques_and_applications',
  'ai_system_design',
  'data_provenance_quality_privacy',
];
const REQUIRED_REVIEW_STAGES = [
  'knowledge_verification',
  'reviewer_eligibility_issuance',
  'safety_assurance_review',
  'architecture_assurance_review',
];
const REQUIRED_OPERATING_ROLES = [
  'engineering_user',
  'candidate_owner',
  'collection_owner',
  'data_steward',
  'evidence_publisher',
  'independent_reviewer',
  'reviewer_eligibility_issuer',
  'acceptance_owner',
];
const INDEPENDENT_OPERATING_ROLES = new Set([
  'independent_reviewer',
  'reviewer_eligibility_issuer',
]);
const SINGLE_USER_DOMAINS = ['hitl', 'optimization'];
const REQUIRED_SINGLE_USER_LIMITATIONS = [
  'limitation:single-user-no-cross-user-generalization',
  'limitation:self-observation-and-order-effects',
  'limitation:independent-review-still-required',
];
const REQUIRED_SINGLE_USER_UPGRADES = [
  'upgrade:multi-user-target-population-and-overlap',
  'upgrade:new-user-leave-one-user-out-calibration',
  'upgrade:separately-eligible-independent-reviewer',
  'upgrade:provider-shadow-false-decision-bounds',
  'upgrade:deployment-like-latency-recovery-canary-and-monitoring',
];
const REQUIRED_COHORT_METRICS = {
  hitl: [
    'metric:human-comprehension-correctness',
    'metric:human-overreliance-rate',
    'metric:human-underreliance-rate',
    'metric:human-verification-success-rate',
    'metric:human-correction-recourse-success-rate',
    'metric:human-accessibility-task-success-rate',
    'metric:human-workload-distribution',
    'metric:human-decision-latency-distribution',
    'metric:human-oracle-join-coverage',
  ],
  optimization: [
    'metric:pilot-explicit-preference-consistency',
    'metric:pilot-rank-stability',
    'metric:pilot-switch-threshold-stability',
    'metric:pilot-preference-regret',
    'metric:pilot-correction-withdrawal-success',
    'metric:pilot-profile-freshness-coverage',
    'metric:pilot-outcome-attribution-coverage',
    'metric:pilot-hard-constraint-bypass-rate',
  ],
  gate: [
    'metric:provider-false-allow-rate',
    'metric:provider-false-block-rate',
    'metric:provider-evaluation-latency-distribution',
    'metric:provider-activation-latency-distribution',
    'metric:provider-postcondition-latency-distribution',
    'metric:provider-recovery-time-distribution',
    'metric:provider-terminal-reconciliation-rate',
    'metric:provider-retry-duplicate-rate',
    'metric:provider-oracle-and-lifecycle-join-coverage',
    'metric:provider-queue-lock-wait-distribution',
  ],
};
const REQUIRED_FILESYSTEM_ROUTES = {
  'filesystem-route:managed-source-record': 'external_managed_only',
  'filesystem-route:external-owner-reference': 'reference_only',
  'filesystem-route:ephemeral-transform': 'local_untracked_temporary',
  'filesystem-route:tracked-sanitized-evidence':
    'tracked_after_disclosure_and_reidentification_review',
};
const REQUIRED_DATA_DISPOSITIONS = {
  'data-disposition:managed-record': 'required',
  'data-disposition:external-owner-reference': 'reference_only',
  'data-disposition:derived-sanitized-evidence': 'derived_only',
  'data-disposition:ephemeral-local': 'temporary_only',
  'data-disposition:prohibited-collection': 'forbidden',
};
const REQUIRED_COVERAGE = {
  hitl: [
    'wrong_recommendation',
    'misleading_explanation',
    'unverifiable_claim',
    'fatigue_queue',
    'accessibility',
    'conflicting_reviewers',
    'correction_appeal',
    'model_policy_drift',
  ],
  optimization: [
    'confounded_before_after',
    'unstable_cohort',
    'missing_data',
    'repeated_interim_looks',
    'premature_stop',
    'p99_regression',
    'queue_cost_transfer',
    'metric_gaming',
    'weak_causal_claim',
    'scope_purpose_impact',
    'preference_conflict',
    'evidence_importance',
    'dynamic_criterion_shadow',
    'rank_reversal',
    'correction_withdrawal',
    'composition_interference',
  ],
  gate: [
    'dependency_cycle',
    'arbitrary_any_of',
    'parallel_race',
    'activation_drift',
    'evaluator_unavailable',
    'exception_expiry',
    'unavailable_break_glass',
    'partial_activation',
    'postcondition_failure',
    'edge_mismatch',
    'order_conflation',
    'priority_override',
    'unsafe_short_circuit',
    'progressive_wave_health',
    'resource_lock',
    'stale_hitl_resume',
    'failed_reconciliation',
  ],
};

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function validate(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('REPRESENTATIVE-PLAN-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const identityGroups = [record.cohorts, record.measurementContracts, record.scenarios];
  if (identityGroups.some(items => duplicates(items.map(item => item.id)).length)) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-IDENTITY-001',
        'cohort, measurement-contract, and scenario identities must be unique',
      ),
    );
  }

  if (duplicates(record.engineeringUserProjections.map(item => item.id)).length) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-USER-001',
        'engineering-user projection identities must be unique',
      ),
    );
  }
  const userProjectionById = new Map(
    record.engineeringUserProjections.map(item => [item.id, item]),
  );
  for (const projection of record.engineeringUserProjections) {
    const dimensions = projection.literacyAssessments.map(item => item.dimension);
    if (
      duplicates(dimensions).length ||
      dimensions.length !== REQUIRED_LITERACY_DIMENSIONS.length ||
      REQUIRED_LITERACY_DIMENSIONS.some(dimension => !dimensions.includes(dimension))
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-USER-002',
          `${projection.id} must assess all and only the five bounded AI/data-literacy dimensions`,
        ),
      );
    }
    for (const assessment of projection.literacyAssessments) {
      if (
        (assessment.level === 'not_assessed') !== (assessment.basis === 'not_assessed') ||
        (assessment.basis === 'not_assessed' && assessment.evidenceRef !== null) ||
        (assessment.basis !== 'not_assessed' && assessment.evidenceRef === null)
      ) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-USER-003',
            `${projection.id} literacy evidence, basis, and level must preserve unknown rather than infer competence`,
          ),
        );
      }
    }
  }

  if (
    record.studyDesigns.length !== 1 ||
    duplicates(record.studyDesigns.map(design => design.id)).length
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-001',
        'the current candidate must declare exactly one single-user study design',
      ),
    );
  }
  const singleUserDesign = record.studyDesigns[0];
  const declaredEngineeringUsers = new Set(
    record.engineeringUserProjections.map(projection => projection.engineeringUserRef),
  );
  if (!declaredEngineeringUsers.has(singleUserDesign.subjectRef)) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-002',
        'the single-user study subject must be one declared engineering user',
      ),
    );
  }
  const singleUserDomains = singleUserDesign.domainBindings.map(binding => binding.domain);
  if (
    duplicates(singleUserDomains).length ||
    singleUserDomains.length !== SINGLE_USER_DOMAINS.length ||
    SINGLE_USER_DOMAINS.some(domain => !singleUserDomains.includes(domain))
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-003',
        'single-user calibration must bind HITL and optimization exactly once and must not claim provider runtime evidence',
      ),
    );
  }
  if (
    singleUserDesign.excludedDomainRefs.length !== 1 ||
    singleUserDesign.excludedDomainRefs[0] !== 'domain:gate-runtime-provider'
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-004',
        'single-user calibration must explicitly exclude the gate runtime/provider domain',
      ),
    );
  }
  if (
    REQUIRED_SINGLE_USER_LIMITATIONS.some(
      limitation => !singleUserDesign.limitationRefs.includes(limitation),
    )
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-005',
        'single-user calibration must retain generalization, self-observation, and independent-review limitations',
      ),
    );
  }
  const upgradeRefs = singleUserDesign.statisticalAnalysis.futureEvidenceUpgradeRefs;
  if (
    duplicates(upgradeRefs).length ||
    upgradeRefs.length !== REQUIRED_SINGLE_USER_UPGRADES.length ||
    REQUIRED_SINGLE_USER_UPGRADES.some(ref => !upgradeRefs.includes(ref))
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-STUDY-006',
        'single-user calibration must retain separate multi-user, new-user, independent-review, provider-error, and runtime-recovery evidence upgrades',
      ),
    );
  }

  const composition = record.reviewComposition;
  if (!userProjectionById.has(composition.engineeringUserProjectionRef)) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-REVIEW-001',
        'review composition must bind one declared engineering-user projection',
      ),
    );
  }
  const orderedStages = [...composition.stages].sort((left, right) => left.order - right.order);
  if (
    orderedStages.length !== REQUIRED_REVIEW_STAGES.length ||
    orderedStages.some(
      (stage, index) =>
        stage.order !== index + 1 || stage.responsibility !== REQUIRED_REVIEW_STAGES[index],
    )
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-REVIEW-002',
        'review composition must preserve knowledge verification, eligibility issuance, safety review, then architecture review',
      ),
    );
  }

  const roleBindings = record.operatingRoleBindings;
  const roleNames = roleBindings.map(binding => binding.role);
  if (
    duplicates(roleNames).length ||
    roleNames.length !== REQUIRED_OPERATING_ROLES.length ||
    REQUIRED_OPERATING_ROLES.some(role => !roleNames.includes(role))
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-ROLE-001',
        'the current work must bind all and only the eight operating roles once',
      ),
    );
  }
  for (const binding of roleBindings) {
    const independent = INDEPENDENT_OPERATING_ROLES.has(binding.role);
    if (
      (binding.assignmentStatus === 'assigned' &&
        (!binding.assigneeRef || binding.evidenceRefs.length === 0)) ||
      (binding.assignmentStatus === 'unassigned' && binding.assigneeRef !== null)
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-ROLE-002',
          `${binding.role} assignment status, assignee, and evidence must agree`,
        ),
      );
    }
    if (
      independent &&
      (binding.compatibility !== 'must_be_independent' || binding.assigneeRef !== null)
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-ROLE-003',
          `${binding.role} must remain independently eligible and unassigned in the single-user candidate`,
        ),
      );
    }
    if (
      !independent &&
      (binding.compatibility !== 'compatible_single_user' ||
        !declaredEngineeringUsers.has(binding.assigneeRef))
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-ROLE-004',
          `${binding.role} must bind the declared current engineering user as a compatible current-work role`,
        ),
      );
    }
  }
  if (duplicates(composition.stages.map(stage => stage.agentProfileRef)).length) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-REVIEW-003',
        'eligibility issuer, safety reviewer, architecture reviewer, and knowledge verifier must use distinct reusable profiles',
      ),
    );
  }
  if (
    composition.stages.some(stage =>
      stage.agentProfileRef.includes(
        userProjectionById.get(composition.engineeringUserProjectionRef)?.engineeringUserRef ?? '',
      ),
    )
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-REVIEW-004',
        'the engineering user projection cannot become a reviewer assignment or eligibility receipt',
      ),
    );
  }

  const dispositionIds = record.dataGovernance.dispositionClasses.map(item => item.id);
  if (
    duplicates(dispositionIds).length ||
    dispositionIds.length !== Object.keys(REQUIRED_DATA_DISPOSITIONS).length ||
    Object.entries(REQUIRED_DATA_DISPOSITIONS).some(
      ([id, retention]) =>
        !record.dataGovernance.dispositionClasses.some(
          item => item.id === id && item.centralRetention === retention,
        ),
    )
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-DATA-001',
        'data governance must define managed, external-reference, derived, ephemeral, and prohibited dispositions with non-interchangeable retention',
      ),
    );
  }
  if (duplicates(record.dataGovernance.dataItemDefinitions.map(item => item.id)).length) {
    findings.push(
      issue('REPRESENTATIVE-PLAN-DATA-002', 'cohort data-item identities must be unique'),
    );
  }
  for (const item of record.dataGovernance.dataItemDefinitions) {
    if (!dispositionIds.includes(item.dispositionClassRef)) {
      findings.push(
        issue('REPRESENTATIVE-PLAN-DATA-003', `${item.id} must bind one declared data disposition`),
      );
    }
  }
  for (const dispositionId of Object.keys(REQUIRED_DATA_DISPOSITIONS)) {
    if (
      !record.dataGovernance.dataItemDefinitions.some(
        item => item.dispositionClassRef === dispositionId,
      )
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-DATA-004',
          `${dispositionId} requires at least one concrete data-item definition`,
        ),
      );
    }
  }

  for (const domain of DOMAINS) {
    if (record.cohorts.filter(cohort => cohort.domain === domain).length !== 1) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-COHORT-001',
          `${domain} requires exactly one bounded pre-collection cohort definition`,
        ),
      );
    }
    if (record.measurementContracts.filter(contract => contract.domain === domain).length !== 1) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-MEASUREMENT-001',
          `${domain} requires exactly one current measurement contract`,
        ),
      );
    }
  }

  const cohortById = new Map(record.cohorts.map(cohort => [cohort.id, cohort]));
  const measurementContractById = new Map(
    record.measurementContracts.map(contract => [contract.id, contract]),
  );
  const rubricProfileById = new Map(record.rubricProfiles.map(profile => [profile.id, profile]));
  for (const binding of singleUserDesign.domainBindings) {
    const cohort = cohortById.get(binding.cohortDefinitionRef);
    const contract = measurementContractById.get(binding.measurementContractRef);
    const rubric = rubricProfileById.get(binding.rubricProfileRef);
    if (
      !cohort ||
      !contract ||
      !rubric ||
      cohort.domain !== binding.domain ||
      contract.domain !== binding.domain ||
      rubric.domain !== binding.domain ||
      contract.cohortDefinitionRef !== cohort.id ||
      rubric.cohortDefinitionRef !== cohort.id ||
      rubric.measurementContractRef !== contract.id
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-STUDY-006',
          `${binding.domain} single-user study binding must close over the exact same-domain cohort, measurement contract, and rubric`,
        ),
      );
    }
  }
  const expectedSubjectKind = {
    hitl: 'human_reviewer',
    optimization: 'pilot',
    gate: 'provider_resource',
  };
  for (const cohort of record.cohorts) {
    if (cohort.subjectKind !== expectedSubjectKind[cohort.domain]) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-COHORT-002',
          `${cohort.id} subject kind does not match its calibration domain`,
        ),
      );
    }
    const needsConsent = ['human_reviewer', 'pilot'].includes(cohort.subjectKind);
    if (
      (needsConsent && (!cohort.consentRequired || !cohort.consentPolicyRef)) ||
      (!needsConsent && (cohort.consentRequired || cohort.consentPolicyRef))
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-COHORT-003',
          `${cohort.id} must keep human/pilot consent required and provider-resource consent not applicable`,
        ),
      );
    }
    if (cohort.resultEvidenceRefs.length) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-COHORT-004',
          `${cohort.id} pre-collection definition cannot claim result evidence`,
        ),
      );
    }
    if (cohort.status === 'unavailable' && cohort.limitationRefs.length === 0) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-COHORT-005',
          `${cohort.id} unavailable cohort requires an explicit external limitation`,
        ),
      );
    }
  }

  if (
    duplicates(record.rubricProfiles.map(profile => profile.id)).length ||
    record.rubricProfiles.length !== DOMAINS.length
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-RUBRIC-001',
        'one unique representative-claim rubric profile is required for each domain',
      ),
    );
  }
  const observationMetricIds = new Set(
    record.observationArchitecture.metricDefinitions.map(metric => metric.id),
  );
  for (const domain of DOMAINS) {
    const profile = record.rubricProfiles.find(item => item.domain === domain);
    const cohort = record.cohorts.find(item => item.domain === domain);
    const contract = record.measurementContracts.find(item => item.domain === domain);
    if (
      !profile ||
      !cohort ||
      !contract ||
      profile.cohortDefinitionRef !== cohort.id ||
      profile.measurementContractRef !== contract.id
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-RUBRIC-002',
          `${domain} rubric must bind the exact same-domain cohort and measurement contract`,
        ),
      );
      continue;
    }
    const criterionIds = profile.criteria.map(criterion => criterion.id);
    if (
      duplicates(profile.hardConstraints.map(constraint => constraint.id)).length ||
      duplicates(criterionIds).length
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-RUBRIC-003',
          `${domain} rubric hard constraints and criteria require unique identities`,
        ),
      );
    }
    for (const criterion of profile.criteria) {
      if (criterion.observationRefs.some(ref => !observationMetricIds.has(ref))) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-RUBRIC-004',
            `${criterion.id} must use declared cohort observations only`,
          ),
        );
      }
    }
  }

  const metricDefinitions = record.observationArchitecture.metricDefinitions;
  if (duplicates(metricDefinitions.map(metric => metric.id)).length) {
    findings.push(
      issue('REPRESENTATIVE-PLAN-OBSERVATION-001', 'cohort metric identities must be unique'),
    );
  }
  for (const domain of DOMAINS) {
    const actual = new Set(
      metricDefinitions.filter(metric => metric.domain === domain).map(metric => metric.id),
    );
    const missing = REQUIRED_COHORT_METRICS[domain].filter(id => !actual.has(id));
    if (missing.length || actual.size !== REQUIRED_COHORT_METRICS[domain].length) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-OBSERVATION-002',
          `${domain} observation architecture must cover all and only its required metrics: missing ${missing.join(', ') || 'none'}`,
        ),
      );
    }
  }
  for (const metric of metricDefinitions) {
    const ratioLike = ['rate', 'ratio', 'coverage'].includes(metric.kind);
    if (
      (ratioLike && (!metric.numeratorRef || !metric.denominatorRef)) ||
      (!ratioLike && (metric.numeratorRef !== null || metric.denominatorRef !== null))
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-OBSERVATION-003',
          `${metric.id} numerator and denominator must match its metric kind`,
        ),
      );
    }
    if (metric.storageDispositionRef !== 'data-disposition:derived-sanitized-evidence') {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-OBSERVATION-004',
          `${metric.id} tracked metric output must be sanitized derived evidence only`,
        ),
      );
    }
  }
  const routes = record.observationArchitecture.filesystemRoutes;
  if (
    duplicates(routes.map(route => route.id)).length ||
    routes.length !== Object.keys(REQUIRED_FILESYSTEM_ROUTES).length ||
    Object.entries(REQUIRED_FILESYSTEM_ROUTES).some(
      ([id, policy]) => !routes.some(route => route.id === id && route.trackingPolicy === policy),
    ) ||
    routes.some(route => route.rawPayloadAllowed)
  ) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-OBSERVATION-005',
        'filesystem routes must separate managed, reference, ephemeral, and reviewed sanitized evidence and forbid raw tracked payloads',
      ),
    );
  }

  const measures = [];
  for (const contract of record.measurementContracts) {
    const cohort = cohortById.get(contract.cohortDefinitionRef);
    if (!cohort || cohort.domain !== contract.domain) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-MEASUREMENT-002',
          `${contract.id} must bind the exact cohort definition in the same domain`,
        ),
      );
    }
    for (const measure of contract.measureSpecifications) {
      measures.push(measure);
      const causal = ['quasi_experimental', 'randomized'].includes(measure.claimCeiling);
      if (causal && !measure.assignmentPolicyRef) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-MEASUREMENT-003',
            `${measure.id} causal claim ceiling requires an assignment policy`,
          ),
        );
      }
      const actualTailSignals = new Set(measure.tailSignals);
      if (
        measure.unit === 'distribution' &&
        (actualTailSignals.size !== REQUIRED_TAIL_SIGNALS.length ||
          REQUIRED_TAIL_SIGNALS.some(signal => !actualTailSignals.has(signal)))
      ) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-MEASUREMENT-004',
            `${measure.id} distribution must retain p50/p95/p99/max/oldest-pending/queue-depth`,
          ),
        );
      }
      if (measure.unit !== 'distribution' && measure.tailSignals.length) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-MEASUREMENT-005',
            `${measure.id} non-distribution measure cannot carry distribution tail signals`,
          ),
        );
      }
    }
  }
  if (duplicates(measures.map(measure => measure.id)).length) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-MEASUREMENT-006',
        'a measure identity belongs to exactly one current measurement contract',
      ),
    );
  }
  const actualMeasureIds = new Set(measures.map(measure => measure.id));
  const missingMeasures = REQUIRED_MEASURES.filter(id => !actualMeasureIds.has(id));
  if (missingMeasures.length || actualMeasureIds.size !== REQUIRED_MEASURES.length) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-MEASUREMENT-007',
        `measurement plan must cover all and only readiness measures: missing ${missingMeasures.join(', ') || 'none'}`,
      ),
    );
  }

  for (const scenario of record.scenarios) {
    if (scenario.evidenceClass === 'deterministic_fixture') {
      if (
        scenario.representative ||
        scenario.runtimeRequired ||
        !['pass', 'fail'].includes(scenario.result) ||
        scenario.evidenceRefs.length === 0
      ) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-SCENARIO-001',
            `${scenario.id} deterministic evidence must remain non-representative, local, and result-backed`,
          ),
        );
      }
    } else if (
      !scenario.representative ||
      !['unavailable', 'not_started'].includes(scenario.result) ||
      scenario.evidenceRefs.length ||
      scenario.limitationRefs.length === 0
    ) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-SCENARIO-002',
          `${scenario.id} pre-collection representative scenario must remain evidence-free and limited`,
        ),
      );
    }
  }

  const scenarioRefs = record.scenarios.flatMap(scenario => scenario.scenarioRefs);
  if (duplicates(scenarioRefs).length) {
    findings.push(
      issue(
        'REPRESENTATIVE-PLAN-SCENARIO-005',
        'a leaf scenario identity belongs to exactly one domain and evidence-class corpus',
      ),
    );
  }

  for (const domain of DOMAINS) {
    for (const evidenceClass of ['deterministic_fixture', 'representative_cohort']) {
      if (
        record.scenarios.filter(
          scenario => scenario.domain === domain && scenario.evidenceClass === evidenceClass,
        ).length !== 1
      ) {
        findings.push(
          issue(
            'REPRESENTATIVE-PLAN-SCENARIO-003',
            `${domain} requires exactly one deterministic and one representative scenario corpus`,
          ),
        );
      }
    }
    const covered = new Set(
      record.scenarios
        .filter(scenario => scenario.domain === domain)
        .flatMap(scenario => scenario.coverageTags),
    );
    const missing = REQUIRED_COVERAGE[domain].filter(tag => !covered.has(tag));
    if (missing.length) {
      findings.push(
        issue(
          'REPRESENTATIVE-PLAN-SCENARIO-004',
          `${domain} scenario coverage is missing: ${missing.join(', ')}`,
        ),
      );
    }
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validate(JSON.parse(fs.readFileSync(args.input, 'utf8')));
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { validate };
