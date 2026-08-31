'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const YAML = require('yaml');

const REPOSITORY_ROOT = path.resolve(__dirname, '../../../../..');
const LOOP_PATH = path.join(
  REPOSITORY_ROOT,
  'artifacts/agent-loop/assessment/agent-review/loop.yaml',
);

function loadLoop() {
  return YAML.parse(fs.readFileSync(LOOP_PATH, 'utf8'));
}

test('review architecture retains its selection policy', () => {
  const architecture = loadLoop().reviewArchitecture;
  for (const key of [
    'selectionSignals',
    'defaultSequence',
    'exceptionalModes',
    'unresolvedPolicy',
  ]) {
    assert.ok(Object.hasOwn(architecture, key), `reviewArchitecture must own ${key}`);
  }
});

test('review investigation resolution remains an additive sibling contract', () => {
  const loop = loadLoop();
  const resolution = loop.reviewInvestigationResolution;
  assert.ok(resolution);
  for (const key of [
    'selectionSignals',
    'defaultSequence',
    'exceptionalModes',
    'unresolvedPolicy',
  ]) {
    assert.equal(
      Object.hasOwn(resolution, key),
      false,
      `reviewInvestigationResolution must not own ${key}`,
    );
  }
  assert.deepEqual(Object.keys(resolution).sort(), [
    'activation',
    'contractRef',
    'kind',
    'promptContract',
    'responsibilityBoundary',
    'schemaRef',
  ]);
});
