#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  evaluateCheckerExecutionModel,
  MODEL_REF,
} = require('./shared_checker_execution_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
let input = MODEL_REF;
let pretty = false;
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index] === '--input') input = process.argv[++index];
  else if (process.argv[index] === '--pretty') pretty = true;
  else {
    process.stderr.write(`unknown option: ${process.argv[index]}\n`);
    process.exit(2);
  }
}

try {
  const candidate = JSON.parse(fs.readFileSync(path.resolve(repoRoot, input), 'utf8'));
  const findings = evaluateCheckerExecutionModel(candidate, repoRoot);
  const result = { valid: findings.length === 0, findingCount: findings.length, findings };
  process.stdout.write(`${JSON.stringify(result, null, pretty ? 2 : 0)}\n`);
  process.exit(findings.length === 0 ? 0 : 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(2);
}
