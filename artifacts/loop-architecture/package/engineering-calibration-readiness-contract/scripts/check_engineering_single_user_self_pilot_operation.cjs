#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-single-user-self-pilot-operation.schema.json'),
    'utf8',
  ),
);

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sha256(content) {
  return `sha256:${crypto.createHash('sha256').update(content).digest('hex')}`;
}

function paired(left, right) {
  return (left === null) === (right === null);
}

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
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

function validate(
  record,
  plan,
  planContent = null,
  run = null,
  runContent = null,
  repoRoot = process.cwd(),
) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];

  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('SELF-PILOT-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const bindings = record.bindings;
  const study = plan?.studyDesigns?.find(item => item.id === bindings.studyDesignRef);
  if (
    !plan ||
    plan.schemaVersion !== 'engineering-representative-calibration-plan/v1' ||
    bindings.candidateScopeRef !== plan.candidateScopeRef ||
    !study ||
    study.mode !== 'single_user_self_pilot' ||
    bindings.participantRef !== study.subjectRef ||
    (planContent && bindings.planDigest !== sha256(planContent))
  ) {
    findings.push(
      issue(
        'SELF-PILOT-BINDING-001',
        'the operation must bind the exact plan bytes, candidate, self-pilot study, and participant',
      ),
    );
  }
  if (
    run &&
    (bindings.runRef !== run.runRef ||
      bindings.candidateScopeRef !== run.candidateScopeRef ||
      (runContent && bindings.runDigest !== sha256(runContent)))
  ) {
    findings.push(
      issue('SELF-PILOT-BINDING-002', 'the operation must bind the supplied canonical run'),
    );
  }

  const expectedCohorts = study?.domainBindings?.map(item => item.cohortDefinitionRef) || [];
  if (!sameSet(record.collectionAuthorizationCandidate.proposedCohortRefs, expectedCohorts)) {
    findings.push(
      issue(
        'SELF-PILOT-AUTH-001',
        'the authorization candidate must preserve exactly the self-pilot HITL and optimization cohorts',
      ),
    );
  }
  const itemMap = new Map(
    (plan?.dataGovernance?.dataItemDefinitions || []).map(item => [
      item.id,
      item.dispositionClassRef,
    ]),
  );
  const invalidItems = record.collectionAuthorizationCandidate.proposedDataItemRefs.filter(
    ref => !itemMap.has(ref) || itemMap.get(ref) === 'data-disposition:prohibited-collection',
  );
  if (invalidItems.length) {
    findings.push(
      issue(
        'SELF-PILOT-AUTH-002',
        'the authorization candidate may contain only planned non-prohibited data items',
      ),
    );
  }

  const environment = record.managedRecordEnvironment;
  const policyPath = path.resolve(repoRoot, environment.policyRef);
  if (
    !fs.existsSync(policyPath) ||
    environment.policyDigest !== sha256(fs.readFileSync(policyPath))
  ) {
    findings.push(
      issue(
        'SELF-PILOT-CUSTODY-000',
        'the managed-record policy ref must resolve to the exact digest-bound repository bytes',
      ),
    );
  }
  const expectedRecordClasses = [
    'record-class:raw-response-and-task-observation',
    'record-class:consent-authorization-and-custody-metadata',
    'record-class:ephemeral-transform',
    'record-class:disclosure-reviewed-descriptive-result',
  ];
  const recordClasses = environment.retentionRules.map(item => item.recordClassRef);
  if (duplicates(recordClasses).length || !sameSet(recordClasses, expectedRecordClasses)) {
    findings.push(
      issue(
        'SELF-PILOT-CUSTODY-001',
        'retention rules must cover exactly raw, control-metadata, ephemeral, and sanitized-result classes',
      ),
    );
  }

  const verification = record.custodyVerification;
  const expectedChecks = [
    'exact_binding',
    'verifier_separation',
    'system_and_custodian_identity',
    'policy_integrity',
    'least_privilege_and_audit',
    'retention_and_deletion',
    'participant_rights',
    'incident_and_lineage',
    'repository_boundary',
  ];
  const checkIds = verification.checks.map(check => check.id);
  if (duplicates(checkIds).length || !sameSet(checkIds, expectedChecks)) {
    findings.push(
      issue('SELF-PILOT-CUSTODY-002', 'custody verification must preserve all nine hard checks'),
    );
  }
  if (!paired(verification.verificationEvidenceRef, verification.verificationEvidenceDigest)) {
    findings.push(
      issue('SELF-PILOT-CUSTODY-003', 'verification evidence ref and digest must appear together'),
    );
  }
  if (!paired(verification.readinessFindingRef, verification.readinessFindingDigest)) {
    findings.push(
      issue('SELF-PILOT-CUSTODY-003A', 'readiness finding ref and digest must appear together'),
    );
  }
  const verificationIdentityFields = [
    verification.verifierRef,
    verification.assignmentEvidenceRef,
    verification.relationshipEvidenceRef,
    verification.readinessFindingRef,
    verification.readinessFindingDigest,
    verification.verificationEvidenceRef,
    verification.verificationEvidenceDigest,
    verification.verifiedAt,
  ];
  if (verification.decision === 'pending') {
    if (
      verificationIdentityFields.some(value => value !== null) ||
      verification.checks.some(check => check.status !== 'unknown' || check.evidenceRefs.length)
    ) {
      findings.push(
        issue(
          'SELF-PILOT-CUSTODY-004',
          'pending custody verification cannot carry verifier, evidence, timestamp, or passed checks',
        ),
      );
    }
  } else {
    if (verificationIdentityFields.some(value => value === null)) {
      findings.push(
        issue(
          'SELF-PILOT-CUSTODY-005',
          'a custody verdict requires exact verifier and evidence fields',
        ),
      );
    }
    if (
      verification.verifierRef === environment.assertionOwnerRef ||
      verification.verifierRef === environment.custodianRef
    ) {
      findings.push(
        issue(
          'SELF-PILOT-CUSTODY-006',
          'the verifier must be distinct from the custody assertion owner and custodian',
        ),
      );
    }
    if (
      ['passed', 'passed_with_limitations'].includes(verification.decision) &&
      verification.checks.some(check => check.status !== 'pass')
    ) {
      findings.push(
        issue(
          'SELF-PILOT-CUSTODY-007',
          'a passing custody verdict requires pass on every non-compensatory check',
        ),
      );
    }
  }
  if (environment.configurationStatus === 'verified' && verification.decision !== 'passed') {
    findings.push(
      issue(
        'SELF-PILOT-CUSTODY-008',
        'verified environment state requires a passing distinct custody verdict',
      ),
    );
  }

  const authorization = record.collectionAuthorizationCandidate;
  if (Date.parse(authorization.proposedValidUntil) <= Date.parse(authorization.proposedValidFrom)) {
    findings.push(
      issue('SELF-PILOT-AUTH-000', 'the proposed authorization validity window must be positive'),
    );
  }
  if (!paired(authorization.decisionEvidenceRef, authorization.decisionEvidenceDigest)) {
    findings.push(
      issue('SELF-PILOT-AUTH-003', 'authorization evidence ref and digest must appear together'),
    );
  }
  const authDecisionFields = [
    authorization.decisionEvidenceRef,
    authorization.decisionEvidenceDigest,
    authorization.decidedAt,
    authorization.validUntil,
  ];
  if (authorization.decision === 'pending' && authDecisionFields.some(value => value !== null)) {
    findings.push(
      issue(
        'SELF-PILOT-AUTH-004',
        'pending authorization cannot carry decision evidence or timestamps',
      ),
    );
  }
  if (authorization.decision === 'authorized') {
    if (
      authDecisionFields.some(value => value === null) ||
      environment.configurationStatus !== 'verified' ||
      verification.decision !== 'passed'
    ) {
      findings.push(
        issue(
          'SELF-PILOT-AUTH-005',
          'authorization requires complete owner evidence and a verified managed-record environment',
        ),
      );
    }
    if (
      authorization.decidedAt &&
      authorization.validUntil &&
      Date.parse(authorization.validUntil) <= Date.parse(authorization.decidedAt)
    ) {
      findings.push(
        issue('SELF-PILOT-AUTH-006', 'authorization expiry must be later than its decision time'),
      );
    }
    if (
      authorization.decidedAt &&
      authorization.validUntil &&
      (Date.parse(authorization.decidedAt) < Date.parse(authorization.proposedValidFrom) ||
        Date.parse(authorization.validUntil) > Date.parse(authorization.proposedValidUntil))
    ) {
      findings.push(
        issue(
          'SELF-PILOT-AUTH-007',
          'the owner decision must not widen the proposed consent-bound validity window',
        ),
      );
    }
  }

  const session = record.session;
  for (const [left, right, label] of [
    [session.actualResponseRef, session.actualResponseDigest, 'actual response'],
    [record.analysis.resultEvidenceRef, record.analysis.resultEvidenceDigest, 'analysis result'],
    [record.settlement.settlementRef, record.settlement.settlementDigest, 'settlement'],
  ]) {
    if (!paired(left, right)) {
      findings.push(
        issue('SELF-PILOT-EVIDENCE-001', `${label} ref and digest must appear together`),
      );
    }
  }
  const sessionStarted = session.status !== 'not_started';
  if (sessionStarted && authorization.decision !== 'authorized') {
    findings.push(
      issue(
        'SELF-PILOT-SESSION-001',
        'a session cannot start before exact collection authorization',
      ),
    );
  }
  if (session.status === 'not_started') {
    if (
      session.actualResponseRef ||
      session.responseInManagedSystem ||
      session.consentTeachBackStatus !== 'not_started' ||
      session.startedAt ||
      session.closedAt ||
      session.correctionCount !== null
    ) {
      findings.push(
        issue(
          'SELF-PILOT-SESSION-002',
          'a not-started session cannot retain participant observations',
        ),
      );
    }
  }
  if (['collecting', 'closed'].includes(session.status)) {
    if (!session.startedAt || session.consentTeachBackStatus !== 'pass') {
      findings.push(
        issue(
          'SELF-PILOT-SESSION-003',
          'collection requires start time and passing consent teach-back',
        ),
      );
    }
  }
  if (session.status === 'closed') {
    if (!session.closedAt || !session.actualResponseRef || !session.responseInManagedSystem) {
      findings.push(
        issue(
          'SELF-PILOT-SESSION-004',
          'a closed session requires an actual managed response ref, digest, and close time',
        ),
      );
    }
  }

  const analysis = record.analysis;
  if (analysis.status === 'not_started') {
    const analysisFields = [
      analysis.observationCount,
      analysis.hardGateResultRef,
      analysis.criterionVectorRef,
      analysis.jointUncertaintyRef,
      analysis.resultEvidenceRef,
      analysis.resultEvidenceDigest,
    ];
    if (analysisFields.some(value => value !== null)) {
      findings.push(
        issue('SELF-PILOT-ANALYSIS-001', 'not-started analysis cannot carry result fields'),
      );
    }
  }
  if (analysis.status === 'analyzed') {
    if (
      session.status !== 'closed' ||
      !session.actualResponseRef ||
      analysis.observationCount === null ||
      analysis.observationCount < 1 ||
      !analysis.hardGateResultRef ||
      !analysis.criterionVectorRef ||
      !analysis.jointUncertaintyRef ||
      !analysis.resultEvidenceRef
    ) {
      findings.push(
        issue(
          'SELF-PILOT-ANALYSIS-002',
          'analysis requires a closed actual-response session and complete bounded result refs',
        ),
      );
    }
  }

  const settlement = record.settlement;
  if (settlement.status === 'settled') {
    if (
      analysis.status !== 'analyzed' ||
      settlement.unresolvedRightsRequestCount !== 0 ||
      !['not_created', 'deleted'].includes(settlement.ephemeralMaterial) ||
      !settlement.managedRecordDispositionRef ||
      !settlement.settlementRef ||
      !settlement.settledAt
    ) {
      findings.push(
        issue(
          'SELF-PILOT-SETTLEMENT-001',
          'settlement requires analyzed evidence, zero unresolved rights, ephemeral cleanup, and disposition evidence',
        ),
      );
    }
  }

  const expectedStatus = {
    specified_not_provisioned: 'awaiting_managed_environment',
    provisioned_unverified: 'awaiting_custody_verification',
  }[environment.configurationStatus];
  if (expectedStatus && record.status !== expectedStatus && record.status !== 'invalidated') {
    findings.push(
      issue(
        'SELF-PILOT-STATE-001',
        `environment state ${environment.configurationStatus} requires operation state ${expectedStatus}`,
      ),
    );
  }
  if (
    environment.configurationStatus === 'verified' &&
    authorization.decision === 'pending' &&
    record.status !== 'awaiting_collection_authorization' &&
    record.status !== 'invalidated'
  ) {
    findings.push(
      issue(
        'SELF-PILOT-STATE-002',
        'verified custody with pending authorization requires awaiting_collection_authorization',
      ),
    );
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token.startsWith('--')) args[token.slice(2)] = argv[index + 1];
  }
  return args;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.plan) {
    process.stderr.write(
      'usage: check_engineering_single_user_self_pilot_operation.cjs --input <record> --plan <plan> [--run <run>]\n',
    );
    process.exit(2);
  }
  const planContent = fs.readFileSync(args.plan);
  const runContent = args.run ? fs.readFileSync(args.run) : null;
  const result = validate(
    JSON.parse(fs.readFileSync(args.input, 'utf8')),
    JSON.parse(planContent.toString('utf8')),
    planContent,
    runContent ? JSON.parse(runContent.toString('utf8')) : null,
    runContent,
    args['repo-root'] ? path.resolve(args['repo-root']) : process.cwd(),
  );
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.valid ? 0 : 1);
}

module.exports = { validate };
