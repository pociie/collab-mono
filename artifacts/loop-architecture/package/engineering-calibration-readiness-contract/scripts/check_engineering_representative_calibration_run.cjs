#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-representative-calibration-run.schema.json'),
    'utf8',
  ),
);

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sha256(content) {
  return `sha256:${crypto.createHash('sha256').update(content).digest('hex')}`;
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

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function paired(left, right) {
  return (left === null) === (right === null);
}

function validate(record, planRecord, planContent = null) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('CALIBRATION-RUN-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  if (!planRecord || planRecord.schemaVersion !== record.planBinding.planSchemaVersion) {
    findings.push(
      issue(
        'CALIBRATION-RUN-PLAN-001',
        'the supplied representative plan must match the declared plan schema version',
      ),
    );
    return { valid: false, findings };
  }
  if (
    record.candidateScopeRef !== planRecord.candidateScopeRef ||
    (planContent && record.planBinding.planDigest !== sha256(planContent))
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-PLAN-002',
        'the run must bind the exact representative-plan bytes and candidate scope',
      ),
    );
  }

  const cohortMap = new Map(planRecord.cohorts.map(cohort => [cohort.id, cohort]));
  const contractMap = new Map(
    planRecord.measurementContracts.map(contract => [contract.id, contract]),
  );
  const measureMap = new Map();
  for (const contract of planRecord.measurementContracts) {
    for (const measure of contract.measureSpecifications) {
      measureMap.set(measure.id, {
        cohortRef: contract.cohortDefinitionRef,
        contractRef: contract.id,
        claimCeiling: measure.claimCeiling,
      });
    }
  }
  const dispositionMap = new Map(
    planRecord.dataGovernance.dataItemDefinitions.map(item => [item.id, item.dispositionClassRef]),
  );

  if (duplicates(record.cohortRuns.map(item => item.cohortRef)).length) {
    findings.push(issue('CALIBRATION-RUN-COHORT-001', 'cohort-run identities must be unique'));
  }
  if (
    !sameSet(
      record.cohortRuns.map(item => item.cohortRef),
      [...cohortMap.keys()],
    )
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-COHORT-002',
        'the run must preserve exactly the three planned cohort identities',
      ),
    );
  }
  for (const run of record.cohortRuns) {
    const cohort = cohortMap.get(run.cohortRef);
    const contract = contractMap.get(run.measurementContractRef);
    if (!cohort || !contract || contract.cohortDefinitionRef !== cohort.id) {
      findings.push(
        issue(
          'CALIBRATION-RUN-COHORT-003',
          `${run.cohortRef} must preserve its exact planned measurement contract`,
        ),
      );
    }
    for (const [left, right, label] of [
      [run.basisReceiptRef, run.basisReceiptDigest, 'basis receipt'],
      [run.managedRecordRef, run.managedRecordDigest, 'managed record'],
    ]) {
      if (!paired(left, right)) {
        findings.push(
          issue(
            'CALIBRATION-RUN-COHORT-004',
            `${run.cohortRef} ${label} reference and digest must appear together`,
          ),
        );
      }
    }
  }

  if (duplicates(record.measureResults.map(item => item.measureRef)).length) {
    findings.push(issue('CALIBRATION-RUN-MEASURE-001', 'measure-result identities must be unique'));
  }
  if (
    !sameSet(
      record.measureResults.map(item => item.measureRef),
      [...measureMap.keys()],
    )
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-MEASURE-002',
        'the run must preserve exactly the six planned measure identities',
      ),
    );
  }
  for (const result of record.measureResults) {
    const planned = measureMap.get(result.measureRef);
    if (
      !planned ||
      result.cohortRef !== planned.cohortRef ||
      result.measurementContractRef !== planned.contractRef ||
      result.claimCeiling !== planned.claimCeiling
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-MEASURE-003',
          `${result.measureRef} must preserve cohort, contract, and claim ceiling`,
        ),
      );
    }
    if (!paired(result.resultEvidenceRef, result.resultEvidenceDigest)) {
      findings.push(
        issue(
          'CALIBRATION-RUN-MEASURE-004',
          `${result.measureRef} evidence reference and digest must appear together`,
        ),
      );
    }
    if (result.status === 'observed' && !result.resultEvidenceRef) {
      findings.push(
        issue(
          'CALIBRATION-RUN-MEASURE-005',
          `${result.measureRef} observed status requires sanitized result evidence`,
        ),
      );
    }
    if (result.status !== 'observed' && result.resultEvidenceRef) {
      findings.push(
        issue(
          'CALIBRATION-RUN-MEASURE-006',
          `${result.measureRef} unavailable or invalidated status cannot retain result evidence`,
        ),
      );
    }
  }

  const plannedDispositionRefs = planRecord.dataGovernance.dispositionClasses.map(item => item.id);
  if (!sameSet(record.dataBoundary.dispositionRefs, plannedDispositionRefs)) {
    findings.push(
      issue(
        'CALIBRATION-RUN-DATA-001',
        'the run data boundary must preserve all five planned disposition classes',
      ),
    );
  }
  const authorization = record.collectionAuthorization;
  const unknownCohorts = authorization.permittedCohortRefs.filter(ref => !cohortMap.has(ref));
  const unknownItems = authorization.permittedDataItemRefs.filter(ref => !dispositionMap.has(ref));
  const prohibitedItems = authorization.permittedDataItemRefs.filter(
    ref => dispositionMap.get(ref) === 'data-disposition:prohibited-collection',
  );
  if (unknownCohorts.length || unknownItems.length || prohibitedItems.length) {
    findings.push(
      issue(
        'CALIBRATION-RUN-DATA-002',
        'authorization may reference only planned cohorts and non-prohibited planned data items',
      ),
    );
  }

  const authFields = [
    authorization.ownerRef,
    authorization.authorityBasisRef,
    authorization.decisionEvidenceRef,
    authorization.decisionEvidenceDigest,
    authorization.decidedAt,
    authorization.validUntil,
  ];
  if (authorization.decision === 'pending') {
    if (
      authFields.some(value => value !== null) ||
      authorization.permittedCohortRefs.length ||
      authorization.permittedDataItemRefs.length
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-AUTH-001',
          'pending collection authorization must not carry authority or permission evidence',
        ),
      );
    }
  } else if (authorization.decision === 'authorized') {
    if (authFields.some(value => value === null)) {
      findings.push(
        issue(
          'CALIBRATION-RUN-AUTH-002',
          'authorized collection requires owner, authority, decision, freshness, and digest evidence',
        ),
      );
    }
    if (!authorization.permittedCohortRefs.length || !authorization.permittedDataItemRefs.length) {
      findings.push(
        issue(
          'CALIBRATION-RUN-AUTH-003',
          'authorized collection must explicitly bound permitted cohorts and data items',
        ),
      );
    }
  }

  const hasStartedCohort = record.cohortRuns.some(run => run.status !== 'not_started');
  const hasOutreach = record.cohortRuns.some(run => run.outreachOccurred);
  const hasObservedMeasure = record.measureResults.some(result => result.status === 'observed');
  if (authorization.decision !== 'authorized' && (hasStartedCohort || hasOutreach)) {
    findings.push(
      issue(
        'CALIBRATION-RUN-AUTH-004',
        'no cohort may become ready, collect, close, or perform outreach without authorization',
      ),
    );
  }
  for (const run of record.cohortRuns) {
    if (run.status === 'not_started') {
      if (
        run.outreachOccurred ||
        run.basisReceiptRef ||
        run.managedRecordRef ||
        run.aggregateParticipantCount !== null ||
        run.withdrawalCount !== null ||
        run.unresolvedWithdrawalCount !== null ||
        run.startedAt ||
        run.closedAt
      ) {
        findings.push(
          issue(
            'CALIBRATION-RUN-STATE-001',
            `${run.cohortRef} not_started state must remain evidence-free and effect-free`,
          ),
        );
      }
    } else if (
      !authorization.permittedCohortRefs.includes(run.cohortRef) ||
      !run.basisReceiptRef ||
      !run.managedRecordRef
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-STATE-002',
          `${run.cohortRef} active state requires explicit permission, basis, and external managed-record binding`,
        ),
      );
    }
  }

  const activeStatuses = new Set(['ready', 'collecting']);
  if (
    record.status === 'not_selected' &&
    (authorization.decision !== 'pending' || hasStartedCohort || hasObservedMeasure || hasOutreach)
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-009',
        'a dormant unselected study must retain pending authority and no collection, outreach, or observation',
      ),
    );
  }
  if (
    record.status === 'awaiting_collection_authorization' &&
    (authorization.decision !== 'pending' || hasStartedCohort || hasObservedMeasure)
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-003',
        'awaiting authorization requires pending authority and no cohort or measure execution',
      ),
    );
  }
  if (
    record.status === 'authorized_not_started' &&
    (authorization.decision !== 'authorized' || hasStartedCohort)
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-004',
        'authorized_not_started requires current authorization and all cohorts not started',
      ),
    );
  }
  if (
    record.status === 'collection_in_progress' &&
    !record.cohortRuns.some(run => activeStatuses.has(run.status))
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-005',
        'collection_in_progress requires at least one ready or collecting cohort',
      ),
    );
  }
  if (
    ['collection_closed', 'analysis_complete', 'publication_reviewed', 'settled'].includes(
      record.status,
    ) &&
    record.cohortRuns.some(run => activeStatuses.has(run.status))
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-006',
        'closed or later states cannot retain ready or collecting cohorts',
      ),
    );
  }
  if (
    hasObservedMeasure &&
    !['analysis_complete', 'publication_reviewed', 'settled'].includes(record.status)
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-007',
        'observed measures require analysis_complete or a later state',
      ),
    );
  }
  if (
    ['denied', 'expired', 'revoked'].includes(authorization.decision) &&
    record.status !== 'invalidated'
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-STATE-008',
        'denied, expired, or revoked collection authority requires invalidated state',
      ),
    );
  }

  const rights = record.rightsReconciliation;
  const rightsCounts = [
    rights.correctionCount,
    rights.withdrawalCount,
    rights.deletionCount,
    rights.unresolvedRequestCount,
  ];
  if (rights.status === 'not_started') {
    if (
      rightsCounts.some(value => value !== null) ||
      rights.settlementRef ||
      rights.settlementDigest
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-RIGHTS-001',
          'not-started rights reconciliation must carry no counts or settlement receipt',
        ),
      );
    }
  } else if (!paired(rights.settlementRef, rights.settlementDigest)) {
    findings.push(
      issue(
        'CALIBRATION-RUN-RIGHTS-002',
        'rights settlement reference and digest must appear together',
      ),
    );
  }
  if (
    record.status === 'settled' &&
    (rights.status !== 'settled' || rights.unresolvedRequestCount !== 0 || !rights.settlementRef)
  ) {
    findings.push(
      issue(
        'CALIBRATION-RUN-RIGHTS-003',
        'settled run requires a digest-bound rights settlement with zero unresolved requests',
      ),
    );
  }

  const publication = record.publicationReview;
  const publicationPairs = [
    [publication.decisionEvidenceRef, publication.decisionEvidenceDigest],
    [publication.disclosureRiskReviewRef, publication.disclosureRiskReviewDigest],
    [publication.reidentificationRiskReviewRef, publication.reidentificationRiskReviewDigest],
  ];
  if (publicationPairs.some(([left, right]) => !paired(left, right))) {
    findings.push(
      issue(
        'CALIBRATION-RUN-PUBLICATION-001',
        'publication decision and risk-review references must pair with their digests',
      ),
    );
  }
  if (publication.publishedEvidenceRefs.length !== publication.publishedEvidenceDigests.length) {
    findings.push(
      issue(
        'CALIBRATION-RUN-PUBLICATION-002',
        'published sanitized evidence references and digests must have equal cardinality',
      ),
    );
  }
  if (publication.decision === 'not_started') {
    if (
      publication.ownerRef ||
      publicationPairs.some(([left]) => left) ||
      publication.publishedEvidenceRefs.length
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-PUBLICATION-003',
          'not-started publication review must carry no owner, review, or publication evidence',
        ),
      );
    }
  }
  if (publication.decision === 'approved') {
    if (
      !publication.ownerRef ||
      publicationPairs.some(([left]) => !left) ||
      !publication.publishedEvidenceRefs.length ||
      !['publication_reviewed', 'settled'].includes(record.status)
    ) {
      findings.push(
        issue(
          'CALIBRATION-RUN-PUBLICATION-004',
          'approved publication requires owner, disclosure and re-identification review, sanitized evidence, and a publication-reviewed state',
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
    else if (argv[index] === '--plan') args.plan = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  if (!args.plan) throw new Error('--plan is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const planContent = fs.readFileSync(args.plan);
    const result = validate(
      JSON.parse(fs.readFileSync(args.input, 'utf8')),
      JSON.parse(planContent.toString('utf8')),
      planContent,
    );
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { sha256, validate };
