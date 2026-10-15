#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { checkProfile, checkProfileValue } = require('./check_study_report_profile.cjs');

const root = process.cwd();
const exampleRef =
  'artifacts/agent-loop/work/external-software-system-study/examples/claude-code-internals-study.report-production-profile.example.json';
const example = JSON.parse(fs.readFileSync(path.resolve(root, exampleRef), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));

test('the prepared Claude Code study report profile passes', () => {
  assert.deepEqual(checkProfile(exampleRef), []);
});

test('a report profile cannot omit an evidence boundary section', () => {
  const value = clone(example);
  value.manuscript.requiredSectionIds = value.manuscript.requiredSectionIds.filter(
    id => id !== 'evidence-and-version-boundary',
  );
  assert.ok(
    checkProfileValue(value).some(issue => issue.includes('evidence-and-version-boundary')),
  );
});

test('file presence and checker success cannot be removed from early-stop protection', () => {
  const value = clone(example);
  value.continuity.prematureCompletionSignals = ['signal:worker-done-without-settlement'];
  const issues = checkProfileValue(value);
  assert.ok(issues.some(issue => issue.includes('pdf-file-exists')));
  assert.ok(issues.some(issue => issue.includes('checker-pass')));
});

test('known PDF inspection and font gaps cannot be hidden at preparation time', () => {
  const value = clone(example);
  value.production.knownCapabilityGaps = ['gap:unrelated'];
  const issues = checkProfileValue(value);
  assert.ok(issues.some(issue => issue.includes('actual-PDF text')));
  assert.ok(issues.some(issue => issue.includes('font qualification')));
});
