#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'schemas/artifact-governance-baseline.schema.json'),
    'utf8',
  ),
);
const ajv = new Ajv2020({ allErrors: true, strict: true });
ajv.addFormat('date-time', value => Number.isFinite(Date.parse(value)));
const validateSchema = ajv.compile(SCHEMA);
const REQUIRED_GUARDRAILS = [
  'authority',
  'correctness',
  'privacy',
  'recoverability',
  'semantic_closure',
];

function finding(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function validate(record) {
  const findings = [];
  if (!validateSchema(record)) {
    findings.push(
      ...validateSchema.errors.map(error =>
        finding('AGB-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const guardrailIds = record.guardrails.map(item => item.id).sort();
  if (JSON.stringify(guardrailIds) !== JSON.stringify(REQUIRED_GUARDRAILS)) {
    findings.push(
      finding(
        'AGB-GUARDRAIL-001',
        'guardrails must contain every non-compensatory dimension exactly once',
      ),
    );
  }

  const defaultContext = record.documentation.defaultContext;
  const expectedTokens = Math.ceil(defaultContext.bytes / 4);
  if (defaultContext.tokenEstimate !== expectedTokens) {
    findings.push(
      finding(
        'AGB-CONTEXT-001',
        'default-context token estimate must use the declared bytes-divided-by-four approximation',
        '$.documentation.defaultContext.tokenEstimate',
      ),
    );
  }

  const classifiedFileCount = Object.values(record.inventory.classificationCounts).reduce(
    (total, value) => total + value,
    0,
  );
  if (classifiedFileCount !== record.inventory.totalFiles) {
    findings.push(
      finding(
        'AGB-INVENTORY-001',
        'eligibility classification counts must equal the exact file inventory count',
        '$.inventory.classificationCounts',
      ),
    );
  }

  const checkerIds = record.checkerObservations.map(item => item.id);
  if (new Set(checkerIds).size !== checkerIds.length) {
    findings.push(finding('AGB-CHECK-001', 'checker observation identities must be unique'));
  }

  let unavailableValueObserved = defaultContext.hopCount === null;
  for (const [index, observation] of record.checkerObservations.entries()) {
    const values = [
      observation.wallMs,
      observation.cpuMs,
      observation.maxRssBytes,
      observation.processCount,
      observation.filesRead,
      observation.parseCount,
      observation.hashCount,
    ];
    unavailableValueObserved ||= values.some(value => value === null);
    if (observation.status === 'unavailable' && observation.resultDigest !== null) {
      findings.push(
        finding(
          'AGB-CHECK-002',
          'an unavailable checker observation cannot claim a result digest',
          `$.checkerObservations[${index}].resultDigest`,
        ),
      );
    }
    if (
      observation.status !== 'unavailable' &&
      (observation.wallMs === null || observation.resultDigest === null)
    ) {
      findings.push(
        finding(
          'AGB-CHECK-003',
          'an executed checker requires wall time and an exact result digest',
          `$.checkerObservations[${index}]`,
        ),
      );
    }
  }

  const reconciliation = record.operationReconciliation;
  const reconciliationCounts = [
    reconciliation.worktreeCount,
    reconciliation.dirtyWorktreeCount,
    reconciliation.liveTerminalCount,
    reconciliation.staleProjectionCount,
    reconciliation.unsettledResourceCount,
  ];
  unavailableValueObserved ||= reconciliationCounts.some(value => value === null);
  if (
    reconciliation.status === 'observed' &&
    (reconciliationCounts.some(value => value === null) || reconciliation.evidenceRefs.length === 0)
  ) {
    findings.push(
      finding(
        'AGB-OPERATION-001',
        'an observed operation reconciliation requires every aggregate and at least one evidence ref',
      ),
    );
  }
  if (
    reconciliation.status === 'unavailable' &&
    reconciliationCounts.some(value => value !== null)
  ) {
    findings.push(
      finding(
        'AGB-OPERATION-002',
        'an unavailable operation reconciliation cannot publish partial aggregates as complete facts',
      ),
    );
  }

  if (unavailableValueObserved && record.limitations.length === 0) {
    findings.push(
      finding(
        'AGB-AVAILABILITY-001',
        'nullable measurements require at least one explicit limitation',
      ),
    );
  }
  if (record.disposition === 'baseline_available' && record.inventory.totalFiles === 0) {
    findings.push(
      finding('AGB-BASELINE-001', 'an available baseline requires a non-empty inventory'),
    );
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const result = { pretty: false, input: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--pretty') result.pretty = true;
    if (argv[index] === '--input') result.input = argv[++index];
  }
  if (!result.input) throw new Error('--input is required');
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const record = JSON.parse(fs.readFileSync(path.resolve(args.input), 'utf8'));
  const validation = validate(record);
  const result = {
    kind: 'artifact-governance-baseline-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: validation.valid,
    findings: validation.findings,
  };
  process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
  process.exitCode = result.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) main();

module.exports = { validate };
