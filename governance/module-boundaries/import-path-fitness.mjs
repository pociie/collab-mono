#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import process from 'node:process';
import {
  filesUnder,
  governanceBoundaries,
  projectRoot,
  readJson,
  relativeToRoot,
  sourceExtensions,
  sourceFilesUnder,
} from '../lib/boundary-governance.mjs';

const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const sourceRoots = ['apps', 'shared', 'config', 'governance', 'e2e'];
const workspaceSpecifierPrefixes = [
  'apps/',
  'shared/',
  'config/',
  'governance/',
  'e2e/',
  'docs/',
  'artifacts/',
  'resources/',
];

const failures = [];
const warnings = [];
const strict = process.argv.includes('--strict');
const boundariesByPackageName = new Map(
  governanceBoundaries().map(boundary => [boundary.packageName, boundary]),
);
const packageSurfacesByPackageName = new Map(
  governanceBoundaries().map(boundary => [boundary.packageName, packageExports(boundary)]),
);

for (const file of sourceRoots.flatMap(root => sourceFilesUnder(root, sourceExtensions))) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[1] ?? match[2];
    if (!specifier) continue;
    const line = source.slice(0, match.index).split(/\r?\n/).length;
    assertImportSpecifier({ file, line, specifier });
  }
}

for (const tsconfig of filesUnder('.', file => file.endsWith('tsconfig.json'))) {
  assertTsconfigPaths(tsconfig);
}

if (warnings.length > 0) {
  console.warn('[import path fitness] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[import path fitness] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exit(1);
}

console.log('[import path fitness] ok');

function assertImportSpecifier({ file, line, specifier }) {
  if (isAbsoluteFilesystemSpecifier(specifier)) {
    failures.push(
      `${relativeToRoot(file)}:${line}: absolute filesystem import is forbidden: ${specifier}`,
    );
    return;
  }

  if (workspaceSpecifierPrefixes.some(prefix => specifier.startsWith(prefix))) {
    failures.push(
      `${relativeToRoot(file)}:${line}: workspace-relative module specifier must use a relative path inside a package or an approved package public surface: ${specifier}`,
    );
  }
}

function assertTsconfigPaths(tsconfig) {
  const relativePath = relative(projectRoot, tsconfig);
  let manifest;
  try {
    manifest = readJson(relativePath);
  } catch (_error) {
    warnings.push(`${relativePath}: unable to parse tsconfig.json`);
    return;
  }

  const paths = manifest.compilerOptions?.paths;
  if (!paths) return;
  const allowedEscapedPathAliases = new Set(
    Array.isArray(manifest.collabGovernance?.allowedEscapedPathAliases)
      ? manifest.collabGovernance.allowedEscapedPathAliases.filter(
          alias => typeof alias === 'string',
        )
      : [],
  );
  for (const [alias, targets] of Object.entries(paths)) {
    const broadAlias = isBroadTsconfigAlias(alias);
    if (broadAlias) {
      warnings.push(
        `${relativePath}: broad paths alias may bypass package public surfaces: ${alias}`,
      );
    }
    for (const target of Array.isArray(targets) ? targets : []) {
      if (typeof target !== 'string') continue;
      if (isAbsoluteFilesystemSpecifier(target)) {
        failures.push(
          `${relativePath}: absolute filesystem tsconfig path target is forbidden: ${target}`,
        );
      }
      if (broadAlias) continue;
      if (
        target.startsWith('../..') &&
        dirname(relativePath) !== '.' &&
        !allowedEscapedPathAliases.has(alias) &&
        !isKnownPackagePublicSurfaceAlias(relativePath, alias, target)
      ) {
        warnings.push(
          `${relativePath}: paths target escapes package boundary: ${alias} -> ${target}`,
        );
      }
    }
  }
}

function isBroadTsconfigAlias(alias) {
  return alias === '*' || alias === '/*' || alias.endsWith('/*');
}

function packageExports(boundary) {
  try {
    const manifest = readJson(`${boundary.currentPath}/package.json`);
    if (!manifest.exports || typeof manifest.exports !== 'object') return new Set();
    return new Set(Object.keys(manifest.exports));
  } catch (_error) {
    return new Set();
  }
}

function isKnownPackagePublicSurfaceAlias(tsconfigPath, alias, target) {
  const parsed = parseCollabSpecifier(alias);
  if (!parsed) return false;
  const boundary = boundariesByPackageName.get(parsed.packageName);
  if (!boundary) return false;
  const surfaces = packageSurfacesByPackageName.get(parsed.packageName);
  if (!surfaces || !isExportedSubpath(surfaces, parsed.subpath)) return false;

  const resolvedTarget = relative(
    projectRoot,
    resolve(projectRoot, dirname(tsconfigPath), target),
  ).replaceAll('\\', '/');
  return (
    resolvedTarget === boundary.currentPath || resolvedTarget.startsWith(`${boundary.currentPath}/`)
  );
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

function isAbsoluteFilesystemSpecifier(specifier) {
  return (
    specifier.startsWith('/') ||
    /^[A-Za-z]:[\\/]/.test(specifier) ||
    specifier.startsWith('file:/') ||
    specifier.includes('/Users/')
  );
}
