#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  checkPackage,
  generatedDirectoryIssues,
  validateDescriptor,
} = require('./check-artifact-plugin.cjs');

const repositoryRoot = path.resolve(__dirname, '../../../../..');
const file = 'artifacts/plugins/architecture/loop-architecture-assurance/artifact-plugin.json';
const record = JSON.parse(fs.readFileSync(path.join(repositoryRoot, file), 'utf8'));

assert.deepEqual(checkPackage().issues, []);

const missingRequired = structuredClone(record);
for (const skill of missingRequired.capabilities.skills) skill.membership = 'conditional';
assert(
  validateDescriptor(missingRequired, file).some(issue =>
    issue.includes('at least one required skill capability'),
  ),
  'A package without a required Skill must fail',
);

const nativeOwnershipFork = structuredClone(record);
nativeOwnershipFork.capabilities.skills[0].ref =
  'artifacts/plugins/architecture/loop-architecture-assurance/skills/loop-architecture-assurance/SKILL.md';
assert(
  validateDescriptor(nativeOwnershipFork, file).some(issue =>
    issue.includes('native owner outside artifacts/plugins'),
  ),
  'A Plugin-local copy must not replace a native capability owner',
);

const dishonestProjection = structuredClone(record);
dishonestProjection.hostProjections[0].exposedCapabilityKinds.push('tool');
assert(
  validateDescriptor(dishonestProjection, file).some(issue =>
    issue.includes('cannot expose repository Tools'),
  ),
  'Reference-only Tools must not become host-native without an adapter',
);

const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-architecture-plugin-'));
try {
  fs.mkdirSync(path.join(tempDirectory, 'generated'));
  assert.deepEqual(generatedDirectoryIssues(tempDirectory), ['generated']);
} finally {
  fs.rmSync(tempDirectory, { recursive: true, force: true });
}

console.log('Loop Architecture Assurance Plugin checker tests passed');
