#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateConsumerSources,
  validatePackage,
} from './codex-plugin-consumer-compatibility-fitness.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const packageRoot = 'artifacts/plugins/architecture/loop-architecture-control';
const descriptor = JSON.parse(
  readFileSync(resolve(projectRoot, packageRoot, 'artifact-plugin.json'), 'utf8'),
);
const manifest = JSON.parse(
  readFileSync(resolve(projectRoot, packageRoot, '.codex-plugin/plugin.json'), 'utf8'),
);
const rubric = JSON.parse(
  readFileSync(resolve(projectRoot, packageRoot, 'plugin-use-rubric.json'), 'utf8'),
);

assert.deepEqual(validatePackage({ packageRoot, descriptor, manifest, rubric }), []);

const scalarPrompt = structuredClone(manifest);
scalarPrompt.interface.defaultPrompt = 'not portable';
assert(
  validatePackage({ packageRoot, descriptor, manifest: scalarPrompt, rubric }).some(issue =>
    issue.includes('defaultPrompt must be an array'),
  ),
);

const experimentalDependency = structuredClone(descriptor);
experimentalDependency.consumerCompatibility.experimentalManagementApi = 'required';
assert(
  validatePackage({ packageRoot, descriptor: experimentalDependency, manifest, rubric }).some(issue =>
    issue.includes('must not require experimental Plugin management APIs'),
  ),
);

const missingSdk = structuredClone(descriptor);
missingSdk.consumerCompatibility.supportedSurfaces =
  missingSdk.consumerCompatibility.supportedSurfaces.filter(item => item.surface !== 'codex_sdk');
assert(
  validatePackage({ packageRoot, descriptor: missingSdk, manifest, rubric }).some(issue =>
    issue.includes('consumer surface codex_sdk'),
  ),
);

const dishonestTool = structuredClone(descriptor);
dishonestTool.hostProjections[0].exposedCapabilityKinds.push('tool');
assert(
  validatePackage({ packageRoot, descriptor: dishonestTool, manifest, rubric }).some(issue =>
    issue.includes('cannot be exposed as native Codex Tools'),
  ),
);

const missingRubricAxis = structuredClone(rubric);
missingRubricAxis.mandatoryCriteria = missingRubricAxis.mandatoryCriteria.filter(
  item => item.id !== 'codex_consumer_compatibility',
);
assert(
  validatePackage({ packageRoot, descriptor, manifest, rubric: missingRubricAxis }).some(issue =>
    issue.includes('must reject Codex consumer compatibility failure'),
  ),
);

assert.deepEqual(
  validateConsumerSources([
    { ref: 'apps/example/adapter.ts', source: "const runtime = 'codex-host-adapter';" },
  ]),
  [],
);
assert(
  validateConsumerSources([
    {
      ref: 'apps/example/domain.ts',
      source: 'export const pluginRef = "artifacts' + '/plugins/demo";',
    },
  ]).some(issue => issue.includes('Codex host adapter')),
);

console.log('Codex Plugin consumer compatibility fitness tests passed');
