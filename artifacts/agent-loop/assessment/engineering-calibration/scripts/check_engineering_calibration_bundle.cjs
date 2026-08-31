#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { validate: validateReadiness } = require('./check_engineering_calibration_readiness.cjs');
const {
  validate: validateRepresentativePlan,
} = require('./check_engineering_representative_calibration_plan.cjs');
const {
  validate: validateReviewInput,
} = require('./check_engineering_independent_review_input.cjs');
const {
  validate: validateRepresentativeRun,
} = require('./check_engineering_representative_calibration_run.cjs');

const DOMAINS = ['hitl', 'optimization', 'gate'];

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sha256(content) {
  return `sha256:${crypto.createHash('sha256').update(content).digest('hex')}`;
}

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function repositoryRef(repoRoot, artifactPath) {
  const relative = path.relative(path.resolve(repoRoot), path.resolve(artifactPath));
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join('/');
}

function loadArtifact(artifactPath) {
  const absolutePath = path.resolve(artifactPath);
  const content = fs.readFileSync(absolutePath);
  return {
    path: absolutePath,
    content,
    record: JSON.parse(content.toString('utf8')),
  };
}

function validateBundle({
  repoRoot,
  readiness,
  representativePlan,
  representativeRun = null,
  reviewInput = null,
}) {
  const findings = [];
  const readinessResult = validateReadiness(readiness.record);
  const planResult = validateRepresentativePlan(representativePlan.record);
  if (!readinessResult.valid) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-ARTIFACT-001',
        `readiness artifact is invalid: ${readinessResult.findings.map(item => item.id).join(', ')}`,
      ),
    );
  }
  if (!planResult.valid) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-ARTIFACT-002',
        `representative plan artifact is invalid: ${planResult.findings.map(item => item.id).join(', ')}`,
      ),
    );
  }
  if (reviewInput) {
    const reviewResult = validateReviewInput(reviewInput.record);
    if (!reviewResult.valid) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-ARTIFACT-003',
          `independent review input is invalid: ${reviewResult.findings.map(item => item.id).join(', ')}`,
        ),
      );
    }
  }
  if (representativeRun) {
    const runResult = validateRepresentativeRun(
      representativeRun.record,
      representativePlan.record,
      representativePlan.content,
    );
    if (!runResult.valid) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-ARTIFACT-004',
          `representative run artifact is invalid: ${runResult.findings
            .map(item => item.id)
            .join(', ')}`,
        ),
      );
    }
  }
  if (findings.length) return { valid: false, findings };

  const readinessRef = repositoryRef(repoRoot, readiness.path);
  const planRef = repositoryRef(repoRoot, representativePlan.path);
  if (!readinessRef || !planRef) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-PATH-001',
        'readiness and representative plan must be repository-contained artifacts',
      ),
    );
    return { valid: false, findings };
  }

  const readinessRecord = readiness.record;
  const planRecord = representativePlan.record;
  const declaredPlan = readinessRecord.representativeCalibrationPlan;
  if (
    declaredPlan.planRef !== planRef ||
    declaredPlan.scenarioCatalogRef !== `${planRef}#scenarios`
  ) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-PLAN-001',
        'readiness plan and scenario-catalog references must resolve to the supplied repository artifact',
      ),
    );
  }

  if (representativeRun) {
    const runRef = repositoryRef(repoRoot, representativeRun.path);
    if (!runRef) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-PATH-002',
          'representative run must be a repository-contained artifact',
        ),
      );
    }
    if (representativeRun.record.planBinding.planRef !== planRef) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-RUN-001',
          'representative run must resolve its plan reference to the supplied repository artifact',
        ),
      );
    }
    if (representativeRun.record.planBinding.planDigest !== sha256(representativePlan.content)) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-RUN-002',
          'representative run must bind the exact supplied plan bytes',
        ),
      );
    }
  }
  if (declaredPlan.planDigest !== sha256(representativePlan.content)) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-PLAN-002',
        'readiness must bind the exact representative-plan bytes',
      ),
    );
  }
  if (
    declaredPlan.schemaVersion !== planRecord.schemaVersion ||
    declaredPlan.candidateScopeRef !== planRecord.candidateScopeRef ||
    !sameSet(
      declaredPlan.engineeringUserProjectionRefs,
      planRecord.engineeringUserProjections.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.studyDesignRefs,
      planRecord.studyDesigns.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.reviewAgentProfileRefs,
      planRecord.reviewComposition.stages.map(item => item.agentProfileRef),
    ) ||
    !sameSet(
      declaredPlan.dataDispositionRefs,
      planRecord.dataGovernance.dispositionClasses.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.dataItemDefinitionRefs,
      planRecord.dataGovernance.dataItemDefinitions.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.cohortDefinitionRefs,
      planRecord.cohorts.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.measurementContractRefs,
      planRecord.measurementContracts.map(item => item.id),
    ) ||
    !sameSet(
      declaredPlan.measureIds,
      planRecord.measurementContracts.flatMap(item =>
        item.measureSpecifications.map(measure => measure.id),
      ),
    )
  ) {
    findings.push(
      issue(
        'CALIBRATION-BUNDLE-PLAN-003',
        'readiness schema, candidate scope, user projections, study designs, review profiles, data dispositions, cohorts, measurement contracts, and measures must exactly project the supplied plan',
      ),
    );
  }

  const cohortByDomain = new Map(planRecord.cohorts.map(item => [item.domain, item]));
  const contractByDomain = new Map(
    planRecord.measurementContracts.map(item => [item.domain, item]),
  );
  const scenarioByLayer = new Map(
    planRecord.scenarios.map(item => [`${item.domain}|${item.evidenceClass}`, item]),
  );
  for (const domain of DOMAINS) {
    for (const evidenceClass of ['deterministic_fixture', 'representative_cohort']) {
      const plane = readinessRecord.calibrationPlanes.find(
        item => item.domain === domain && item.evidenceClass === evidenceClass,
      );
      const scenario = scenarioByLayer.get(`${domain}|${evidenceClass}`);
      if (
        !plane ||
        !scenario ||
        plane.scopeRef !== scenario.subjectScopeRef ||
        !sameSet(plane.scenarioRefs, scenario.scenarioRefs)
      ) {
        findings.push(
          issue(
            'CALIBRATION-BUNDLE-SCENARIO-001',
            `${domain} ${evidenceClass} readiness plane must exactly project its plan corpus scope and leaf scenarios`,
          ),
        );
      }
    }
    const representativePlane = readinessRecord.calibrationPlanes.find(
      item => item.domain === domain && item.evidenceClass === 'representative_cohort',
    );
    const cohort = cohortByDomain.get(domain);
    const contract = contractByDomain.get(domain);
    if (
      !representativePlane ||
      !cohort ||
      !contract ||
      representativePlane.scopeRef !== cohort.scopeRef ||
      representativePlane.cohortDefinitionRef !== cohort.id ||
      representativePlane.measurementContractRef !== contract.id ||
      contract.cohortDefinitionRef !== cohort.id
    ) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-PLANE-001',
          `${domain} representative plane must preserve the plan cohort scope and measurement binding`,
        ),
      );
    }
  }

  const plannedMeasures = new Map();
  for (const contract of planRecord.measurementContracts) {
    for (const measure of contract.measureSpecifications) {
      plannedMeasures.set(measure.id, { contractRef: contract.id, measure });
    }
  }
  for (const measure of readinessRecord.operationalMeasures) {
    const planned = plannedMeasures.get(measure.id);
    if (
      !planned ||
      measure.measurementContractRef !== planned.contractRef ||
      measure.ownerRef !== planned.measure.ownerRef ||
      measure.unit !== planned.measure.unit
    ) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-MEASURE-001',
          `${measure.id} must preserve its exact plan contract, owner, and unit`,
        ),
      );
    }
  }

  if (reviewInput) {
    const review = reviewInput.record;
    const criteria = review.criteriaAndPolicy;
    if (
      criteria.calibrationManifestRef !== readinessRef ||
      criteria.calibrationManifestDigest !== sha256(readiness.content)
    ) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-REVIEW-001',
          'review input must bind the supplied readiness artifact reference and exact bytes',
        ),
      );
    }
    if (
      criteria.representativeCalibrationPlanRef !== planRef ||
      criteria.representativeCalibrationPlanDigest !== sha256(representativePlan.content)
    ) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-REVIEW-002',
          'review input must bind the supplied representative-plan reference and exact bytes',
        ),
      );
    }
    if (representativeRun) {
      const runRef = repositoryRef(repoRoot, representativeRun.path);
      if (
        criteria.representativeCalibrationRunRef !== runRef ||
        criteria.representativeCalibrationRunDigest !== sha256(representativeRun.content)
      ) {
        findings.push(
          issue(
            'CALIBRATION-BUNDLE-REVIEW-004',
            'review input must bind the supplied representative-run reference and exact bytes',
          ),
        );
      }
    }
    if (
      review.candidate.candidateRef !== readinessRecord.candidate.trackedCandidateRef ||
      review.candidate.baseCommit !== readinessRecord.candidate.baseCommit
    ) {
      findings.push(
        issue(
          'CALIBRATION-BUNDLE-REVIEW-003',
          'review input and readiness must identify the same candidate and base commit',
        ),
      );
    }
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false, repoRoot: process.cwd() };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--readiness') args.readiness = argv[++index];
    else if (argv[index] === '--representative-plan') args.representativePlan = argv[++index];
    else if (argv[index] === '--representative-run') args.representativeRun = argv[++index];
    else if (argv[index] === '--review-input') args.reviewInput = argv[++index];
    else if (argv[index] === '--repo-root') args.repoRoot = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.readiness) throw new Error('--readiness is required');
  if (!args.representativePlan) throw new Error('--representative-plan is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validateBundle({
      repoRoot: args.repoRoot,
      readiness: loadArtifact(args.readiness),
      representativePlan: loadArtifact(args.representativePlan),
      ...(args.representativeRun
        ? { representativeRun: loadArtifact(args.representativeRun) }
        : {}),
      ...(args.reviewInput ? { reviewInput: loadArtifact(args.reviewInput) } : {}),
    });
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { loadArtifact, repositoryRef, sha256, validateBundle };
