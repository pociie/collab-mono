#!/usr/bin/env node

const assert = require('node:assert/strict');

const {
  checkRepository,
  loadCatalogs,
  validateCatalogs,
} = require('./check_ai_execution_contract.cjs');

const repositoryResult = checkRepository();
assert.deepEqual(repositoryResult.issues, []);
assert.equal(repositoryResult.summary.modes, 6);
assert.equal(repositoryResult.summary.capabilities, 16);
assert.equal(repositoryResult.summary.evidenceTiers, 5);

const invalidCatalogs = structuredClone(loadCatalogs());
invalidCatalogs.modes.modes[0].candidateCapabilities.push('unknown_capability');
invalidCatalogs.evidence.tiers[0].requiredKinds.push('unknown_evidence');

const invalidResult = validateCatalogs(invalidCatalogs);
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown capability')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown evidence kind')));

process.stdout.write('AI execution contract checker tests passed.\n');
