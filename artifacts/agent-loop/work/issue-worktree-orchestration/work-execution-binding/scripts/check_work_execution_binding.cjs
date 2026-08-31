#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/work-execution-binding.schema.json'), 'utf8'),
);
const FORBIDDEN_KEYS = [
  /prompt(text|body|content)?$/i,
  /transcript/i,
  /chain.*thought/i,
  /private.*reason/i,
  /credential/i,
  /secret/i,
  /token/i,
  /terminal.*handle/i,
  /provider.*session.*id/i,
];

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

function computedDigest(binding) {
  const copy = JSON.parse(JSON.stringify(binding));
  if (copy.integrity) delete copy.integrity.bindingDigest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function privacyFindings(value, pointer = '$', findings = []) {
  if (typeof value === 'string') {
    if (value.startsWith('/') || value.startsWith('file://')) {
      findings.push(issue('absolute_path', 'tracked binding contains an absolute path', pointer));
    }
    return findings;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => privacyFindings(item, `${pointer}[${index}]`, findings));
    return findings;
  }
  if (!value || typeof value !== 'object') return findings;
  for (const [key, item] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.some(pattern => pattern.test(key)) && item !== false) {
      findings.push(issue('forbidden_content_key', `prohibited key: ${key}`, `${pointer}.${key}`));
    }
    privacyFindings(item, `${pointer}.${key}`, findings);
  }
  return findings;
}

function checkBinding(binding) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(binding)) {
    for (const error of validate.errors || []) {
      findings.push(
        issue(
          'schema',
          error.message || 'schema validation failed',
          error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$',
        ),
      );
    }
  }
  findings.push(...privacyFindings(binding));

  const requiredEvents = new Set(['hitl_required', 'review_ready', 'completed', 'stopped']);
  const delivered = new Set(binding.notificationPolicy?.deliverOn || []);
  if (
    delivered.size !== requiredEvents.size ||
    [...requiredEvents].some(event => !delivered.has(event))
  ) {
    findings.push(
      issue(
        'notification_boundary',
        'deliverOn must contain exactly hitl_required, review_ready, completed, and stopped',
        '$.notificationPolicy.deliverOn',
      ),
    );
  }

  const execution = binding.execution || {};
  if (execution.runRef === null && (execution.taskRef !== null || execution.dispatchRef !== null)) {
    findings.push(
      issue(
        'orchestration_ref_chain',
        'Task or Dispatch evidence cannot exist without a Run ref',
        '$.execution',
      ),
    );
  }
  if (execution.taskRef === null && execution.dispatchRef !== null) {
    findings.push(
      issue(
        'dispatch_without_task',
        'Dispatch evidence cannot exist without a Task ref',
        '$.execution.dispatchRef',
      ),
    );
  }

  const expectedDigest = computedDigest(binding);
  if (binding.integrity?.bindingDigest !== expectedDigest) {
    findings.push(
      issue(
        'integrity_digest_mismatch',
        `bindingDigest must equal ${expectedDigest}`,
        '$.integrity.bindingDigest',
      ),
    );
  }
  return findings.sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function main(argv) {
  if (argv.length !== 1) {
    process.stderr.write('usage: check_work_execution_binding.cjs <binding.json>\n');
    return 2;
  }
  const file = argv[0];
  const binding = JSON.parse(fs.readFileSync(file, 'utf8'));
  const findings = checkBinding(binding);
  process.stdout.write(
    `${JSON.stringify(
      {
        schemaVersion: 'work-execution-binding-report/v1',
        status: 'report_only',
        file,
        acceptedAsEvidence: findings.length === 0,
        authorityEffect: 'none',
        findings,
      },
      null,
      2,
    )}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

module.exports = { checkBinding, computedDigest };
