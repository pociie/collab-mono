#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { checkRepository } = require('./check_gate_definitions.cjs');

const root = process.cwd();

test('all native Gate units conform to the shared shape', () => {
  assert.deepEqual(checkRepository().issues, []);
});

test('the shared Gate Hook portfolio is native and reusable', () => {
  const result = checkRepository();
  assert.equal(result.summary.hooks, 8);
  assert.ok(result.summary.gates >= 19);
});

test('Gate Hook attachments stay ref-only and compatible with their timing', () => {
  const files = fs
    .readdirSync(path.join(root, 'artifacts/gates/loop-assurance'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => path.join(root, 'artifacts/gates/loop-assurance', entry.name, 'gate.json'));
  for (const file of files.filter(candidate => fs.existsSync(candidate))) {
    const gate = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const attachment of gate.hookAttachments || []) {
      assert.ok(attachment.hookRef.startsWith('artifacts/gates/hooks/'));
      assert.equal(Object.hasOwn(attachment, 'procedure'), false);
      assert.equal(Object.hasOwn(attachment, 'gateResult'), false);
    }
  }
});

test('execution-preparation Gates have no package semantic owner', () => {
  const files = fs
    .readdirSync(path.join(root, 'artifacts/gates/execution-preparation'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry =>
      path.join(root, 'artifacts/gates/execution-preparation', entry.name, 'gate.json'),
    );
  assert.equal(files.length, 5);
  for (const file of files)
    assert.ok(!fs.readFileSync(file, 'utf8').includes('artifacts/loop-architecture/package/'));
});
