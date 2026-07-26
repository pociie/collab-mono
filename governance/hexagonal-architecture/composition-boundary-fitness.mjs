#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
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
const compositionSpecifierPattern = /^@collab\/(?:feature|service|app)-[^/]+\/composition$/;

for (const root of applicationRoots()) {
  assertApplicationDoesNotImportCompositionSurface(root);
}

if (warnings.length > 0) {
  console.warn('[composition boundary] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[composition boundary] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[composition boundary] ok');
}

if (!strict && failures.length > 0) {
  console.warn('[composition boundary] report-only mode: failures are visible but non-blocking');
  process.exitCode = 0;
}

function applicationRoots() {
  return [
    ...governanceBoundaries()
      .map(boundary => `${boundary.currentPath}/application`)
      .filter(root => existsSync(root)),
    'apps/web/react/src/application',
  ].filter(root => existsSync(root));
}

function assertApplicationDoesNotImportCompositionSurface(root) {
  for (const file of sourceFilesUnder(root, sourceExtensions)) {
    const source = readFileSync(file, 'utf8');
    for (const { specifier, line } of importSpecifiers(source)) {
      if (!compositionSpecifierPattern.test(specifier)) continue;
      warnings.push(
        `${relativeToRoot(file)}:${line}: application layer should depend on inbound/read-model/local ports, not composition surface: ${specifier}`,
      );
    }
  }
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => ({
      specifier: match[1] ?? match[2],
      line: source.slice(0, match.index).split(/\r?\n/).length,
    }))
    .filter(match => Boolean(match.specifier));
}
