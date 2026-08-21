#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-managed-record-custody-readiness.schema.json'),
    'utf8',
  ),
);

const CHECK_IDS = [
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

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sha256(content) {
  return `sha256:${crypto.createHash('sha256').update(content).digest('hex')}`;
}

function paired(left, right) {
  return (left === null) === (right === null);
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

function exactFileBinding(repoRoot, ref, digest) {
  const target = path.resolve(repoRoot, ref);
  return fs.existsSync(target) && sha256(fs.readFileSync(target)) === digest;
}

function validate(
  record,
  plan,
  run,
  operation,
  repoRoot = process.cwd(),
  planContent = null,
  runContent = null,
  operationContent = null,
) {
  const ajv = new Ajv2020({ allErrors: true, strict: true, formats: {} });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];

  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('CUSTODY-READINESS-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const bindingPairs = [
    ['planRef', 'planDigest'],
    ['operationRef', 'operationDigest'],
    ['policyRef', 'policyDigest'],
  ];
  for (const [refField, digestField] of bindingPairs) {
    if (!exactFileBinding(repoRoot, record.bindings[refField], record.bindings[digestField])) {
      findings.push(
        issue(
          'CUSTODY-READINESS-BINDING-001',
          `${refField} must resolve to the exact digest-bound repository bytes`,
          `bindings.${refField}`,
        ),
      );
    }
  }
  if (
    (planContent && record.bindings.planDigest !== sha256(planContent)) ||
    (runContent && record.bindings.runDigest !== sha256(runContent)) ||
    (operationContent && record.bindings.operationDigest !== sha256(operationContent))
  ) {
    findings.push(
      issue(
        'CUSTODY-READINESS-BINDING-003',
        'the finding must bind the exact supplied plan, run and operation bytes',
      ),
    );
  }

  if (
    !plan ||
    !run ||
    !operation ||
    record.bindings.candidateScopeRef !== plan.candidateScopeRef ||
    record.bindings.candidateScopeRef !== run.candidateScopeRef ||
    record.bindings.candidateScopeRef !== operation.bindings.candidateScopeRef ||
    record.bindings.runRef !== run.runRef ||
    record.bindings.runRef !== operation.bindings.runRef ||
    record.bindings.runDigest !== operation.bindings.runDigest ||
    record.bindings.planRef !== operation.bindings.planRef ||
    record.bindings.planDigest !== operation.bindings.planDigest ||
    record.bindings.policyRef !== operation.managedRecordEnvironment.policyRef ||
    record.bindings.policyDigest !== operation.managedRecordEnvironment.policyDigest
  ) {
    findings.push(
      issue(
        'CUSTODY-READINESS-BINDING-002',
        'candidate, plan, run, operation and policy identities must close exactly',
      ),
    );
  }

  if (
    record.environment.configurationStatus !==
      operation.managedRecordEnvironment.configurationStatus ||
    record.environment.systemRef !== operation.managedRecordEnvironment.systemRef ||
    record.environment.custodianRef !== operation.managedRecordEnvironment.custodianRef ||
    record.environment.assertionOwnerRef !== operation.managedRecordEnvironment.assertionOwnerRef ||
    record.environment.privateLocatorPublished !== false
  ) {
    findings.push(
      issue(
        'CUSTODY-READINESS-ENVIRONMENT-001',
        'the finding must preserve the operation environment identity and private-locator boundary',
      ),
    );
  }

  if (!paired(record.environment.controlReceiptRef, record.environment.controlReceiptDigest)) {
    findings.push(
      issue(
        'CUSTODY-READINESS-ENVIRONMENT-002',
        'control receipt ref and digest must appear together',
      ),
    );
  }

  const checkIds = record.checks.map(check => check.id);
  if (
    duplicates(checkIds).length ||
    checkIds.length !== CHECK_IDS.length ||
    CHECK_IDS.some(id => !checkIds.includes(id))
  ) {
    findings.push(
      issue('CUSTODY-READINESS-CHECK-001', 'all nine non-compensatory checks must appear once'),
    );
  }

  const verifier = record.verifier;
  const verifierFields = [
    verifier.verifierRef,
    verifier.assignmentEvidenceRef,
    verifier.relationshipEvidenceRef,
    verifier.conflictEvidenceRef,
  ];
  if (!paired(verifier.verificationEvidenceRef, verifier.verificationEvidenceDigest)) {
    findings.push(
      issue(
        'CUSTODY-READINESS-VERIFIER-001',
        'verification evidence ref and digest must appear together',
      ),
    );
  }
  if (verifier.decision === 'not_assigned') {
    if (
      verifierFields.some(value => value !== null) ||
      verifier.verificationEvidenceRef !== null ||
      verifier.verifiedAt !== null
    ) {
      findings.push(
        issue(
          'CUSTODY-READINESS-VERIFIER-002',
          'an unassigned verifier cannot carry assignment, relationship, conflict or verdict evidence',
        ),
      );
    }
  } else {
    if (verifierFields.some(value => value === null)) {
      findings.push(
        issue(
          'CUSTODY-READINESS-VERIFIER-003',
          'an assigned verifier requires assignment, relationship and conflict evidence',
        ),
      );
    }
    if (
      verifier.verifierRef === record.environment.custodianRef ||
      verifier.verifierRef === record.environment.assertionOwnerRef
    ) {
      findings.push(
        issue(
          'CUSTODY-READINESS-VERIFIER-004',
          'the verifier must be distinct from the custodian and assertion owner',
        ),
      );
    }
  }

  const allChecksPass = record.checks.every(check => check.status === 'pass');
  const environmentStatus = record.environment.configurationStatus;
  if (environmentStatus === 'specified_not_provisioned') {
    if (
      record.environment.controlReceiptRef !== null ||
      verifier.decision !== 'not_assigned' ||
      record.status !== 'awaiting_provisioning' ||
      record.disposition.result !== 'not_ready' ||
      record.disposition.nextWakeCondition !== 'wake:provision-private-managed-environment' ||
      allChecksPass
    ) {
      findings.push(
        issue(
          'CUSTODY-READINESS-STATE-001',
          'an unprovisioned environment must remain not-ready and wake only on private provisioning evidence',
        ),
      );
    }
  }
  if (environmentStatus === 'provisioned_unverified') {
    if (
      record.environment.controlReceiptRef === null ||
      !['assigned', 'not_assigned'].includes(verifier.decision) ||
      record.status !== 'awaiting_distinct_verifier' ||
      record.disposition.result !== 'ready_for_distinct_verification' ||
      record.disposition.nextWakeCondition !==
        'wake:managed-record-custody-and-distinct-custody-verifier'
    ) {
      findings.push(
        issue(
          'CUSTODY-READINESS-STATE-002',
          'provisioned but unverified custody needs a control receipt and a distinct-verifier wake',
        ),
      );
    }
  }
  if (environmentStatus === 'verified') {
    if (
      verifier.decision !== 'passed' ||
      verifier.verificationEvidenceRef === null ||
      verifier.verifiedAt === null ||
      !allChecksPass ||
      record.status !== 'ready_for_owner_decision' ||
      record.disposition.result !== 'ready_for_owner_decision' ||
      record.disposition.blockerRefs.length ||
      record.disposition.nextWakeCondition !== 'wake:collection-owner-digest-bound-decision'
    ) {
      findings.push(
        issue(
          'CUSTODY-READINESS-STATE-003',
          'verified custody requires a distinct passing verdict, nine passing checks and owner-decision wake',
        ),
      );
    }
  }
  if (verifier.decision === 'passed' && !allChecksPass) {
    findings.push(
      issue(
        'CUSTODY-READINESS-CHECK-002',
        'a passing verdict cannot compensate for any non-passing hard check',
      ),
    );
  }
  if (
    record.status === 'invalid' &&
    (record.disposition.result !== 'invalid' || record.disposition.nextWakeCondition !== null)
  ) {
    findings.push(
      issue('CUSTODY-READINESS-STATE-004', 'invalid state must be terminal and effect-free'),
    );
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--pretty') args.pretty = true;
    else if (value.startsWith('--')) args[value.slice(2)] = argv[++index];
  }
  return args;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const required = ['input', 'plan', 'run', 'operation'];
  const missing = required.filter(name => !args[name]);
  if (missing.length) {
    process.stderr.write(`missing required arguments: ${missing.join(', ')}\n`);
    process.exit(2);
  }
  const read = target => fs.readFileSync(path.resolve(target));
  const inputContent = read(args.input);
  const planContent = read(args.plan);
  const runContent = read(args.run);
  const operationContent = read(args.operation);
  const result = validate(
    JSON.parse(inputContent),
    JSON.parse(planContent),
    JSON.parse(runContent),
    JSON.parse(operationContent),
    args['repo-root'] ? path.resolve(args['repo-root']) : process.cwd(),
    planContent,
    runContent,
    operationContent,
  );
  process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
  process.exit(result.valid ? 0 : 1);
}

module.exports = { validate };
