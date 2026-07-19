#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import process from 'node:process';
import {
  governanceBoundaries,
  readJson,
  relativeToRoot,
  sourceExtensions,
  sourceFilesUnder,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const activeSourceRoots = ['apps', 'shared', 'e2e'];
const internalLayerSubpaths = new Set(['domain', 'application', 'adapters']);
const boundaryByPackageName = new Map(
  governanceBoundaries().map(boundary => [boundary.packageName, boundary]),
);
const packageSurfacesByPackageName = new Map(
  governanceBoundaries().map(boundary => [boundary.packageName, packageExports(boundary)]),
);

for (const file of activeSourceRoots.flatMap(root => sourceFilesUnder(root, sourceExtensions))) {
  const source = readFileSync(file, 'utf8');
  for (const { specifier, line } of importSpecifiers(source)) {
    assertPublicPackageImport(file, line, specifier);
  }
}

if (warnings.length > 0) {
  console.warn('[package public import] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[package public import] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[package public import] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[package public import] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}

function assertPublicPackageImport(file, line, specifier) {
  if (!specifier.startsWith('@collab/')) return;
  const parsed = parseCollabSpecifier(specifier);
  if (!parsed) return;
  const { packageName, subpath } = parsed;
  const boundary = boundaryByPackageName.get(packageName);
  if (!boundary) return;

  if (subpath === '.' && !boundary.publicSurfacePolicy.allowRootImports) {
    failures.push(
      `${relativeToRoot(file)}:${line}: ${packageName} root import is not an approved public surface; use an explicit exported subpath`,
    );
    return;
  }

  const firstSubpathSegment = subpath === '.' ? '' : subpath.slice(2).split('/')[0];
  if (internalLayerSubpaths.has(firstSubpathSegment)) {
    failures.push(
      `${relativeToRoot(file)}:${line}: cross-package imports must not target internal layer ${specifier}`,
    );
    return;
  }

  const surfaces = packageSurfacesByPackageName.get(packageName);
  if (!surfaces) {
    warnings.push(
      `${relativeToRoot(file)}:${line}: ${packageName} has no package.json exports map; public surface cannot be verified`,
    );
    return;
  }

  if (!isExportedSubpath(surfaces, subpath)) {
    warnings.push(
      `${relativeToRoot(file)}:${line}: ${specifier} is not declared in ${packageName} package exports`,
    );
  }
}

function packageExports(boundary) {
  try {
    const manifest = readJson(`${boundary.currentPath}/package.json`);
    if (!manifest.exports || typeof manifest.exports !== 'object') return undefined;
    return new Set(Object.keys(manifest.exports));
  } catch (_error) {
    return undefined;
  }
}

function isExportedSubpath(surfaces, subpath) {
  if (surfaces.has(subpath)) return true;
  for (const surface of surfaces) {
    if (!surface.endsWith('/*')) continue;
    const prefix = surface.slice(0, -1);
    if (subpath.startsWith(prefix)) return true;
  }
  return false;
}

function parseCollabSpecifier(specifier) {
  const parts = specifier.split('/');
  if (parts.length < 2 || parts[0] !== '@collab') return undefined;
  const packageName = parts.slice(0, 2).join('/');
  const subpath = parts.length === 2 ? '.' : `./${parts.slice(2).join('/')}`;
  return { packageName, subpath };
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => ({
      specifier: match[1] ?? match[2],
      line: source.slice(0, match.index).split(/\r?\n/).length,
    }))
    .filter(match => Boolean(match.specifier));
}
