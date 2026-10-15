#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkPackage, validateDescriptor } = require('./check-artifact-plugin.cjs');

const packageRoot = path.resolve(__dirname, '..');
const file = 'artifacts/plugins/tooling/workspace-agent-operations/artifact-plugin.json';
const record = JSON.parse(fs.readFileSync(path.join(packageRoot, 'artifact-plugin.json')));
assert.deepEqual(checkPackage().issues, []);

const escaped = structuredClone(record);
escaped.capabilities.tools[0].ref = 'artifacts/knowledge/tools/orca-cli-capability-profile.md';
assert(validateDescriptor(escaped, file).some(issue => issue.includes('external-surface package')));

const noSkill = structuredClone(record);
noSkill.capabilities.skills[0].membership = 'conditional';
assert(validateDescriptor(noSkill, file).some(issue => issue.includes('required skill')));

const dishonest = structuredClone(record);
dishonest.capabilities.tools[0].effectClass = 'external_effect';
assert(validateDescriptor(dishonest, file).some(issue => issue.includes('readOnlyHint conflicts')));

console.log('Workspace Agent Operations Plugin checker tests passed');
