#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspectGatePolicy } from './knowledge-repository-gate-policy-fitness.mjs';

const policy = JSON.parse(
  readFileSync(
    resolve(
      'artifacts/agent-loop/execution-preparation/context-resolution/policy/knowledge-repository-gate.policy.json',
    ),
    'utf8',
  ),
);
assert.deepEqual(inspectGatePolicy(policy), []);
const invalid = structuredClone(policy);
invalid.rules.find(rule => rule.ruleClass === 'semantic').strength = 'strict';
assert.ok(inspectGatePolicy(invalid).some(finding => finding.includes('semantic rule')));
console.log('knowledge repository gate policy fitness tests: ok');
