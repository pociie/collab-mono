#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildCandidate,
  CANDIDATE_REF,
  PHASE60_REF,
} = require('./phase55_engineering_operation_model.cjs');
const {
  renderPrettierJson,
} = require('../../../../improvement/engineering-optimization/scripts/render_prettier_json.cjs');

const repoRoot = path.resolve(__dirname, '../../../../../..');
const { candidate, phase60 } = buildCandidate(repoRoot);
const outputs = [
  [CANDIDATE_REF, renderPrettierJson(candidate, CANDIDATE_REF, repoRoot)],
  [PHASE60_REF, renderPrettierJson(phase60, PHASE60_REF, repoRoot)],
];
const check = process.argv.includes('--check');

let stale = false;
for (const [relativePath, expected] of outputs) {
  const outputPath = path.join(repoRoot, relativePath);
  if (check) {
    let current = null;
    try {
      current = fs.readFileSync(outputPath);
    } catch {}
    if (!current || !current.equals(Buffer.from(expected))) {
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
