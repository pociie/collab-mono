#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkPackage, validateDescriptor } = require('./check-artifact-plugin.cjs');
const record = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../artifact-plugin.json')));
assert.deepEqual(checkPackage().issues, []);
const escaped = structuredClone(record);
escaped.capabilities.tools[0].ref = 'artifacts/knowledge/tools/git-capability-profile.md';
assert(validateDescriptor(escaped).some(issue => issue.includes('external-surface package')));
const noTool = structuredClone(record);
for (const tool of noTool.capabilities.tools) tool.membership = 'conditional';
assert(validateDescriptor(noTool).some(issue => issue.includes('required tool')));
const dishonest = structuredClone(record);
dishonest.capabilities.tools[0].effectClass = 'external_effect';
assert(validateDescriptor(dishonest).some(issue => issue.includes('readOnlyHint conflicts')));
console.log('Source Collaboration Plugin checker tests passed');
