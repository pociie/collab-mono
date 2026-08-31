#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkRepository, validateDescriptor } = require('./check_artifact_plugins.cjs');

const root = process.cwd();
const file = 'artifacts/plugins/engineering/harbor-artifact-improvement/artifact-plugin.json';
const record = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

assert.deepEqual(checkRepository().issues, []);

const widened = structuredClone(record);
widened.capabilities.tools[0].ref =
  'artifacts/plugins/engineering/harbor-artifact-improvement/scripts/copied-owner.py';
assert(
  validateDescriptor(widened, file).some(issue => issue.includes('must bind a native owner')),
  'Plugin-local copied Tool ownership must fail',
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

const highCardinality = structuredClone(record);
highCardinality.observability.forbiddenMetricAttributes = ['prompt'];
assert(
  validateDescriptor(highCardinality, file).some(issue =>
    issue.includes('forbiddenMetricAttributes must include run'),
  ),
  'high-cardinality identity exclusions must be explicit',
);

console.log('Artifact Plugin checker tests passed');
