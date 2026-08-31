#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkRepository, checkRequirements } = require('./check_requirements.cjs');

test('current repository requirement ownership converges', () => {
  const result = checkRepository();
  assert.deepEqual(result.issues, []);
  assert.equal(result.summary.requirements, 14);
  assert.equal(result.summary.workflows, 4);
  assert.equal(result.summary.ownerPurposeClasses, 9);
});

test('an empty requirement unit set cannot satisfy ownership', () => {
  const issues = [];
  checkRequirements([], issues);
  assert.ok(issues.some(item => item.startsWith('requirements_empty:')));
});
