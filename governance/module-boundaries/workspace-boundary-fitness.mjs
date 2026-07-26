#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import process from 'node:process';
import {
  filesUnder,
  governanceBoundaries,
  projectRoot,
  readJson,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const packageRoots = [
  'config',
  'shared',
  'apps/components',
  'apps/infra',
  'apps/web',
  'apps/tools',
  'e2e',
];
const rootManifest = readJson('package.json');
const workspaces = new Set(rootManifest.workspaces ?? []);
const packageDirs = new Set(
  packageRoots.flatMap(root =>
    filesUnder(root, file => file.endsWith('package.json')).map(file =>
      relative(projectRoot, dirname(file)),
    ),
  ),
);
const boundaryPaths = new Set(governanceBoundaries().map(boundary => boundary.currentPath));
const packageBoundaryPaths = new Set(
  governanceBoundaries()
    .filter(boundary => existsSync(`${boundary.currentPath}/package.json`))
    .map(boundary => boundary.currentPath),
);

for (const workspace of workspaces) {
  if (!existsSync(`${workspace}/package.json`)) {
    failures.push(`package.json: workspace does not contain package.json: ${workspace}`);
  }
  if (!boundaryPaths.has(workspace)) {
    warnings.push(
      `package.json: workspace is not represented in module-boundary-map.mjs: ${workspace}`,
    );
  }
}

for (const packageDir of packageDirs) {
  if (!workspaces.has(packageDir)) {
    failures.push(`${packageDir}/package.json: package directory is missing from root workspaces`);
  }
}

for (const boundaryPath of packageBoundaryPaths) {
  if (!workspaces.has(boundaryPath)) {
    failures.push(`${boundaryPath}: boundary package is missing from root workspaces`);
  }
}

if (warnings.length > 0) {
  console.warn('[workspace boundary] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[workspace boundary] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[workspace boundary] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[workspace boundary] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}
