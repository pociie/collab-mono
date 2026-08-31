#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const YAML = require('yaml');
const { checkLoop, checkRepository } = require('./check_agent_loops.cjs');

const loopRef = 'artifacts/agent-loop/execution-preparation/context-resolution/loop.yaml';

test('all native Agent Loop v2 units are valid', () => {
  const result = checkRepository();
  assert.deepEqual(result.issues, []);
  assert.ok(result.loops >= 4);
});

test('a Loop binding must resolve one role in its Agent Architecture', () => {
  const loop = YAML.parse(fs.readFileSync(loopRef, 'utf8'));
  loop.agentBindings[0].roleId = 'unregistered-curator';
  const issues = [];
  checkLoop(loopRef, loop, issues);
  assert.ok(issues.some(item => item.startsWith('agent_architecture_role:')));
});

test('management and inspection Loops own exact checker and Gate Hook attachment selections', () => {
  const loop = YAML.parse(fs.readFileSync(loopRef, 'utf8'));
  loop.purposeClass = 'management';
  loop.hookBindings = [];
  for (const binding of loop.gateBindings || []) delete binding.hookAttachmentIds;
  const issues = [];
  checkLoop(loopRef, loop, issues);
  assert.ok(issues.includes(`checker_bindings:${loopRef}`));
  assert.ok(issues.includes(`hook_bindings:${loopRef}`));
});

test('a non-Hook artifact cannot be selected as a reusable Hook', () => {
  const loop = YAML.parse(fs.readFileSync(loopRef, 'utf8'));
  loop.hookBindings = [
    {
      id: 'invalid-hook',
      hookRef: 'artifacts/agent-loop/assessment/engineering-evaluation/contract.md',
      stageId: loop.localWorkflow.entryStageId,
      timing: 'before',
      failurePolicy: 'hold',
      receiptRequired: true,
    },
  ];
  const issues = [];
  checkLoop(loopRef, loop, issues);
  assert.ok(issues.includes(`hook_ref:${loopRef}:invalid-hook`));
});
