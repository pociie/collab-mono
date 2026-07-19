#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import process from 'node:process';
import {
  governanceBoundaries,
  relativeToRoot,
  sourceExtensions,
  sourceFilesUnder,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

for (const boundary of governanceBoundaries()) {
  assertContextMapPolicy(boundary);
}

if (warnings.length > 0) {
  console.warn('[context map] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[context map] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[context map] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[context map] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}

function assertContextMapPolicy(boundary) {
  const forbiddenPackages = boundary.contextMapPolicy.forbiddenPackageDependencies ?? [];
  if (forbiddenPackages.length === 0) return;

  for (const file of sourceFilesUnder(boundary.currentPath, sourceExtensions)) {
    const source = readFileSync(file, 'utf8');
    for (const { specifier, line } of importSpecifiers(source)) {
      const forbidden = forbiddenPackages.find(packageName =>
        matchesPackageSpecifier(specifier, packageName),
      );
      if (!forbidden) continue;
      failures.push(
        `${relativeToRoot(file)}:${line}: ${boundary.key} must not depend on ${forbidden}; model the collaboration in the orchestrating context or update the context map policy explicitly`,
      );
    }
  }
}

function matchesPackageSpecifier(specifier, packageName) {
  return specifier === packageName || specifier.startsWith(`${packageName}/`);
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => ({
      specifier: match[1] ?? match[2],
      line: source.slice(0, match.index).split(/\r?\n/).length,
    }))
    .filter(match => Boolean(match.specifier));
}
