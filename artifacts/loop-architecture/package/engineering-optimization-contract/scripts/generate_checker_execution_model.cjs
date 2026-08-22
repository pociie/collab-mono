#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildCheckerExecutionModel, MODEL_REF } = require('./shared_checker_execution_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const outputPath = path.join(repoRoot, MODEL_REF);
const model = buildCheckerExecutionModel(repoRoot).model;
const expected = `${JSON.stringify(model, null, 2)}\n`;
const check = process.argv.includes('--check');

if (check) {
  let current = null;
  try {
    current = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  } catch {}
  if (JSON.stringify(current) !== JSON.stringify(model)) {
    process.stderr.write(`${MODEL_REF} is stale; run the generator without --check\n`);
    process.exit(1);
  }
  process.stdout.write(`${MODEL_REF} is current\n`);
} else {
  fs.writeFileSync(outputPath, expected);
  process.stdout.write(`wrote ${MODEL_REF}\n`);
}
