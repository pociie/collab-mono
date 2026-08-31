#!/usr/bin/env node
// Generates an immutable Phase 50 work-item record, not a reusable policy.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  CANDIDATE_REF,
  FIXTURE_REF,
  RECEIPT_REF,
  REPO_ROOT,
  buildCandidate,
  buildFixtureCorpus,
  buildMeasurementReceipt,
} = require('./artifact_package_migration_model.cjs');

function render(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function outputs() {
  const candidate = buildCandidate();
  const candidateContent = render(candidate);
  const receipt = buildMeasurementReceipt(candidate, candidateContent);
  return [
    [CANDIDATE_REF, candidateContent],
    [FIXTURE_REF, render(buildFixtureCorpus())],
    [RECEIPT_REF, render(receipt)],
  ];
}

function main() {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [ref, content] of outputs()) {
    const target = path.join(REPO_ROOT, ref);
    if (check) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) stale.push(ref);
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  }
  if (stale.length) {
    process.stderr.write(`generated artifact drift: ${stale.join(', ')}\n`);
    return 1;
  }
  process.stdout.write(
    check
      ? 'artifact package migration generation is deterministic\n'
      : `${CANDIDATE_REF}\n${RECEIPT_REF}\n`,
  );
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(`generation failure: ${error.message}\n`);
    process.exitCode = 2;
  }
}

module.exports = { outputs, render };
