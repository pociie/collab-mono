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
assert.equal(repositoryResult.summary.modelQualityClasses, 3);
assert.equal(repositoryResult.summary.reasoningEfforts, 6);
assert.equal(repositoryResult.summary.providerModels, 3);

const invalidCatalogs = structuredClone(loadCatalogs());
invalidCatalogs.modes.modes[0].candidateCapabilities.push('unknown_capability');
invalidCatalogs.evidence.tiers[0].requiredKinds.push('unknown_evidence');
invalidCatalogs.modelPolicy.authorityEffect = 'grant';
invalidCatalogs.openaiModels.aliases['broken-alias'] = 'unknown-model';
invalidCatalogs.openaiModels.models[0].qualityClass = 'unknown-quality';
invalidCatalogs.openaiModels.models[0].pricing.standard.short.input = -1;

const invalidResult = validateCatalogs(invalidCatalogs);
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown capability')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown evidence kind')));
assert.ok(invalidResult.issues.some(issue => issue.includes('authorityEffect must be none')));
assert.ok(invalidResult.issues.some(issue => issue.includes('references unknown model')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown quality class')));
assert.ok(invalidResult.issues.some(issue => issue.includes('invalid standard/short/input rate')));

process.stdout.write('AI execution contract checker tests passed.\n');
