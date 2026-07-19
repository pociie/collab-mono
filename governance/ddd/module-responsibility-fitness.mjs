#!/usr/bin/env node

import { dirname, relative } from 'node:path';
import process from 'node:process';
import {
  boundaryByPath,
  componentBoundaries,
  filesUnder,
  projectRoot,
  readJson,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const boundariesByPath = boundaryByPath();
const componentPackages = filesUnder(
  'apps/components',
  file => file.endsWith('package.json') && !file.includes('/dist/'),
).map(file => relative(projectRoot, dirname(file)));

const componentPackageSet = new Set(componentPackages);

for (const packageDir of componentPackages) {
  const manifest = readJson(`${packageDir}/package.json`);
  const boundary = boundariesByPath.get(packageDir);
  if (!boundary) {
    failures.push(
      `${packageDir}/package.json: component package is not registered in module-boundary-map.mjs`,
    );
    continue;
  }

  if (manifest.name !== boundary.packageName) {
    failures.push(
      `${packageDir}/package.json: expected package name ${boundary.packageName}, found ${manifest.name}`,
    );
  }

  assertRepositoryBandPolicy(boundary);
  assertPackageNameExpectation(boundary, manifest.name);
}

for (const boundary of componentBoundaries()) {
  if (!componentPackageSet.has(boundary.currentPath)) {
    failures.push(`${boundary.currentPath}: registered component boundary is missing package.json`);
  }
}

assertDuplicateBasenameClassification();

if (warnings.length > 0) {
  console.warn('[ddd module responsibility] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[ddd module responsibility] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[ddd module responsibility] ok');
}

if (!strict && failures.length > 0) {
  console.warn(
    '[ddd module responsibility] report-only mode: failures are visible but non-blocking',
  );
  process.exitCode = 0;
}

function assertRepositoryBandPolicy(boundary) {
  const band = repositoryBand(boundary.currentPath);
  if (Array.isArray(boundary.repositoryBands)) {
    if (!boundary.repositoryBands.includes(band)) {
      failures.push(
        `${boundary.currentPath}: repository band ${band} is not listed in explicit governance.repositoryBands (${boundary.repositoryBands.join(
          ', ',
        )})`,
      );
    }
    return;
  }

  const allowedLayersByBand = {
    'core-domain': new Set(['feature']),
    'generic-sub-domain': new Set(['service', 'app-service']),
    'supporting-domain': new Set(['supporting-app', 'app-service']),
  };
  const allowed = allowedLayersByBand[band];
  if (!allowed) return;
  if (!allowed.has(boundary.layer)) {
    failures.push(
      `${boundary.currentPath}: ${band} package is registered as layer ${boundary.layer}; expected one of ${[
        ...allowed,
      ].join(', ')}`,
    );
  }
}

function assertPackageNameExpectation(boundary, packageName) {
  if (Array.isArray(boundary.packageNamePrefixes)) {
    if (boundary.packageNamePrefixes.some(prefix => packageName.startsWith(prefix))) return;
    failures.push(
      `${boundary.currentPath}: package ${packageName} does not match explicit governance.packageNamePrefixes (${boundary.packageNamePrefixes.join(
        ', ',
      )})`,
    );
    return;
  }

  const expectedPrefixByLayer = new Map([
    ['feature', '@collab/feature-'],
    ['service', '@collab/service-'],
    ['app-service', '@collab/app-'],
    ['supporting-app', '@collab/app-'],
  ]);
  const expectedPrefix = expectedPrefixByLayer.get(boundary.layer);
  if (!expectedPrefix || packageName.startsWith(expectedPrefix)) return;

  warnings.push(
    `${boundary.currentPath}: package ${packageName} does not match default prefix ${expectedPrefix}; keep only with explicit boundary-map role metadata`,
  );
}

function assertDuplicateBasenameClassification() {
  const byBasename = new Map();
  for (const boundary of componentBoundaries()) {
    const basename = boundary.currentPath.split('/').at(-1);
    const boundaries = byBasename.get(basename) ?? [];
    boundaries.push(boundary);
    byBasename.set(basename, boundaries);
  }

  for (const [basename, boundaries] of byBasename) {
    if (boundaries.length < 2) continue;
    const roleKeys = new Set(
      boundaries.map(
        boundary =>
          `${boundary.layer}:${boundary.role}:${boundary.shape}:${repositoryBand(boundary.currentPath)}`,
      ),
    );
    if (roleKeys.size === boundaries.length) continue;
    failures.push(
      `${basename}: duplicate component basename must have distinct layer/repository-band classification (${boundaries
        .map(boundary => boundary.currentPath)
        .join(', ')})`,
    );
  }
}

function repositoryBand(path) {
  const parts = path.split('/');
  if (parts[0] !== 'apps' || parts[1] !== 'components') return 'outside-components';
  return parts[2] ?? 'unclassified';
}
