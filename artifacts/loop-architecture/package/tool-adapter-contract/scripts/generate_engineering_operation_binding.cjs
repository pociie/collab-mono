#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildCandidate,
  CANDIDATE_REF,
  PHASE60_REF,
} = require('./phase55_engineering_operation_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const { candidate, phase60 } = buildCandidate(repoRoot);
const outputs = [
  [CANDIDATE_REF, `${JSON.stringify(candidate, null, 2)}\n`],
  [PHASE60_REF, `${JSON.stringify(phase60, null, 2)}\n`],
];
const check = process.argv.includes('--check');

let stale = false;
for (const [relativePath, expected] of outputs) {
  const outputPath = path.join(repoRoot, relativePath);
  if (check) {
    let current = null;
    try {
      current = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    } catch {}
    if (JSON.stringify(current) !== JSON.stringify(JSON.parse(expected))) {
      stale = true;
      process.stderr.write(`${relativePath} is stale; run the generator without --check\n`);
    }
  } else {
    fs.writeFileSync(outputPath, expected);
    process.stdout.write(`wrote ${relativePath}\n`);
  }
}
if (stale) process.exit(1);
if (check) process.stdout.write('Phase 55 engineering operation generated outputs are current\n');
