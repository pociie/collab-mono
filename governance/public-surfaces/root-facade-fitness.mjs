#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { governanceBoundaries, projectRoot } from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const internalLayerSpecifiers = ['./domain', './application', './adapters'];

for (const boundary of governanceBoundaries()) {
  assertRootFacade(boundary);
}

if (warnings.length > 0) {
  console.warn('[root facade] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[root facade] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[root facade] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[root facade] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}

function assertRootFacade(boundary) {
  const indexPath = `${boundary.currentPath}/index.ts`;
  const absoluteIndexPath = resolve(projectRoot, indexPath);
  if (!existsSync(absoluteIndexPath)) return;

  const forbiddenSpecifiers = new Set([
    ...(boundary.publicSurfacePolicy.allowRootImports ? [] : internalLayerSpecifiers),
    ...(boundary.rootFacadePolicy.forbiddenSpecifiers ?? []),
  ]);
  if (forbiddenSpecifiers.size === 0) return;

  const source = readFileSync(absoluteIndexPath, 'utf8');
  for (const { specifier, line } of importSpecifiers(source)) {
    for (const forbidden of forbiddenSpecifiers) {
      if (matchesLocalSpecifier(specifier, forbidden)) {
        failures.push(
          `${indexPath}:${line}: root index.ts must not export internal or legacy surface: ${specifier}`,
        );
      }
    }
  }
}

function matchesLocalSpecifier(specifier, forbidden) {
  return (
    specifier === forbidden ||
    specifier.startsWith(`${forbidden}/`) ||
    specifier.startsWith(`${forbidden}.`)
  );
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => ({
      specifier: match[1] ?? match[2],
      line: source.slice(0, match.index).split(/\r?\n/).length,
    }))
    .filter(match => Boolean(match.specifier));
}
