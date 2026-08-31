#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildCheckerExecutionModel, MODEL_REF } = require('./shared_checker_execution_model.cjs');
const { renderPrettierJson } = require('./render_prettier_json.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const outputPath = path.join(repoRoot, MODEL_REF);
const model = buildCheckerExecutionModel(repoRoot).model;
const expected = renderPrettierJson(model, MODEL_REF, repoRoot);
const check = process.argv.includes('--check');

if (check) {
  let current = null;
  try {
    current = fs.readFileSync(outputPath);
  } catch {}
  if (!current || !current.equals(Buffer.from(expected))) {
    process.stderr.write(`${MODEL_REF} is stale; run the generator without --check\n`);
    process.exit(1);
  }
  process.stdout.write(`${MODEL_REF} is current\n`);
} else {
  fs.writeFileSync(outputPath, expected);
  process.stdout.write(`wrote ${MODEL_REF}\n`);
}
