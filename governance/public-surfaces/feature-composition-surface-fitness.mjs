#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { governanceBoundaries, projectRoot, readJson } from '../lib/boundary-governance.mjs';

const failures = [];
const warnings = [];
const strict = process.argv.includes('--strict');

const forbiddenExportNamePatterns = [
  {
    pattern: /^create[A-Za-z0-9]+UseCase$/,
    reason: 'use-case factories must stay behind module-level composition bundles',
  },
  {
    pattern: /^[A-Za-z0-9]+Factories$/,
    reason: 'public composition entries should expose collaboration bundles, not factory bags',
  },
];

for (const boundary of featureBoundariesWithCompositionExports()) {
  assertCompositionSurface(boundary);
}

if (warnings.length > 0) {
  console.warn('[feature composition surface] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[feature composition surface] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[feature composition surface] ok');
}

function featureBoundariesWithCompositionExports() {
  return governanceBoundaries().filter(boundary => {
    if (boundary.layer !== 'feature') return false;
    try {
      const manifest = readJson(`${boundary.currentPath}/package.json`);
      return Object.hasOwn(manifest.exports ?? {}, './composition');
    } catch (_error) {
      return false;
    }
  });
}

function assertCompositionSurface(boundary) {
  const entry = `${boundary.currentPath}/composition/index.ts`;
  if (!existsSync(resolve(projectRoot, entry))) {
    failures.push(`${entry}: missing package composition entry`);
    return;
  }

  const actual = [...exportedNames(entry)].sort();
  const allowedExports = boundary.compositionSurfacePolicy.allowedExports;
  if (Array.isArray(allowedExports)) {
    const allowed = [...allowedExports].sort();
    const unexpected = actual.filter(name => !allowed.includes(name));
    const missing = allowed.filter(name => !actual.includes(name));
    if (unexpected.length > 0) {
      failures.push(`${entry}: unexpected public composition exports: ${unexpected.join(', ')}`);
    }
    if (missing.length > 0) {
      failures.push(`${entry}: missing expected public composition exports: ${missing.join(', ')}`);
    }
  }

  for (const name of boundary.compositionSurfacePolicy.forbiddenExports ?? []) {
    if (actual.includes(name)) {
      failures.push(`${entry}: must not re-export ${name} from feature composition surface`);
    }
  }

  for (const name of actual) {
    const forbidden = forbiddenExportNamePatterns.find(item => item.pattern.test(name));
    if (forbidden) {
      failures.push(`${entry}: must not export ${name}; ${forbidden.reason}`);
    }
  }
}

function exportedNames(relativePath, seen = new Set()) {
  if (seen.has(relativePath)) return new Set();
  seen.add(relativePath);

  const path = resolve(projectRoot, relativePath);
  if (!existsSync(path)) return new Set();

  const source = readFileSync(path, 'utf8');
  const names = new Set();

  for (const match of source.matchAll(/export\s+(?:type\s+)?\{([\s\S]*?)\}\s+from\s+['"]/gm)) {
    for (const name of namesFromExportList(match[1])) {
      names.add(name);
    }
  }

  for (const match of source.matchAll(
    /export\s+(?:class|function|const|let|var|interface|type)\s+([A-Za-z0-9_]+)/gm,
  )) {
    names.add(match[1]);
  }

  for (const match of source.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/gm)) {
    for (const name of exportedNames(resolveExportTarget(relativePath, match[1]), seen)) {
      names.add(name);
    }
  }

  return names;
}

function resolveExportTarget(fromRelativePath, specifier) {
  const target = resolve(projectRoot, dirname(fromRelativePath), specifier);
  if (specifier.endsWith('.js')) {
    return `${target.slice(projectRoot.length + 1, -'.js'.length)}.ts`;
  }
  return target.slice(projectRoot.length + 1);
}

function namesFromExportList(list) {
  return list
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(item =>
      item
        .split(/\s+as\s+/)
        .pop()
        .trim(),
    )
    .filter(Boolean);
}
