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
const file = 'artifacts/plugins/engineering/harbor-artifact-improvement/artifact-plugin.json';
const record = JSON.parse(fs.readFileSync(path.join(repositoryRoot, file), 'utf8'));

assert.deepEqual(checkPackage().issues, []);

const bindingContract = structuredClone(record);
bindingContract.consumerRefs = ['artifacts/agent-loop/example/loop.yaml'];
assert(
  validateDescriptor(bindingContract, file).some(issue =>
    issue.includes('must NOT have additional properties'),
  ),
  'A Plugin-to-consumer binding contract must fail schema validation',
);

const centralized = structuredClone(record);
centralized.qualification.rubricRef = 'artifacts/plugins/spec/plugin-use-rubric.json';
assert(
  validateDescriptor(centralized, file).some(issue =>
    issue.includes('must be owned inside this Plugin package'),
  ),
  'A shared or external Plugin rubric must fail package ownership validation',
);

const dispersedLifecycleOwner = structuredClone(record);
dispersedLifecycleOwner.ownerRef =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/loop.yaml';
assert(
  validateDescriptor(dispersedLifecycleOwner, file).some(issue =>
    issue.includes('ownerRef must route package lifecycle'),
  ),
  'Plugin package lifecycle must route through the dedicated management Loop',
);

const dishonest = structuredClone(record);
dishonest.hostProjections[0].exposedCapabilityKinds.push('tool');
dishonest.hostProjections[0].referenceOnlyCapabilityKinds = [];
assert(
  validateDescriptor(dishonest, file).some(issue =>
    issue.includes('cannot expose repository Tools'),
  ),
  'Codex Tool exposure without a native adapter must fail',
);

const missingRequiredSkill = structuredClone(record);
for (const skill of missingRequiredSkill.capabilities.skills) skill.membership = 'conditional';
assert(
  validateDescriptor(missingRequiredSkill, file).some(issue =>
    issue.includes('at least one required skill capability'),
  ),
  'A package without a required Skill must fail cohesive membership validation',
);

const highCardinality = structuredClone(record);
highCardinality.observability.forbiddenMetricAttributes = ['prompt'];
assert(
  validateDescriptor(highCardinality, file).some(issue =>
    issue.includes('forbiddenMetricAttributes must include run'),
  ),
  'High-cardinality identity exclusions must remain explicit',
);

const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-plugin-check-'));
try {
  fs.mkdirSync(path.join(tempDirectory, 'generated'));
  assert.deepEqual(
    generatedDirectoryIssues(tempDirectory),
    ['generated'],
    'Plugin-local generated directories must be detected',
  );
} finally {
  fs.rmSync(tempDirectory, { recursive: true, force: true });
}

console.log('Artifact Plugin checker tests passed');
