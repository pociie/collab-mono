#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { governanceBoundaries, projectRoot, readJson } from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const defaultFeatureExports = ['.', './inbound', './read-model', './composition'];

for (const boundary of governanceBoundaries()) {
  assertPackageExportSurface(boundary);
}

if (warnings.length > 0) {
  console.warn('[package export surface] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[package export surface] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[package export surface] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[package export surface] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}

function assertPackageExportSurface(boundary) {
  const packageJsonPath = `${boundary.currentPath}/package.json`;
  if (!existsSync(resolve(projectRoot, packageJsonPath))) return;

  const manifest = readJson(packageJsonPath);
  const exportsMap = manifest.exports;
  const policy = boundary.packageExportPolicy;
  const requiredExports = new Set([
    ...(boundary.layer === 'feature' ? defaultFeatureExports : []),
    ...(policy.requiredExports ?? []),
  ]);

  if (!exportsMap || typeof exportsMap !== 'object') {
    if (requiredExports.size > 0 || Array.isArray(policy.allowedExports)) {
      failures.push(`${packageJsonPath}: package exports map is required`);
    }
    return;
  }

  const actual = Object.keys(exportsMap).sort();
  for (const subpath of requiredExports) {
    if (!actual.includes(subpath)) {
      failures.push(`${packageJsonPath}: missing package export: ${subpath}`);
    }
  }

  if (Array.isArray(policy.allowedExports)) {
    const allowed = [...policy.allowedExports].sort();
    const unexpected = actual.filter(subpath => !allowed.includes(subpath));
    const missing = allowed.filter(subpath => !actual.includes(subpath));
    if (unexpected.length > 0) {
      failures.push(
        `${packageJsonPath}: unexpected package exports: ${unexpected.join(', ')}; configure boundary governance.packageExportPolicy.allowedExports before exposing new public subpaths`,
      );
    }
    if (missing.length > 0) {
      failures.push(`${packageJsonPath}: missing expected package exports: ${missing.join(', ')}`);
    }
  }

  for (const subpath of policy.forbiddenExports ?? []) {
    if (actual.includes(subpath)) {
      failures.push(`${packageJsonPath}: forbidden package export remains: ${subpath}`);
    }
  }
}
