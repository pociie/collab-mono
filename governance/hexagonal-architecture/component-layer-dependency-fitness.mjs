#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import process from 'node:process';
import {
  fullHexagonalBoundaries,
  projectRoot,
  relativeToRoot,
  sourceFilesUnder,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const domainForbiddenPackagePrefixes = [
  '@dapr/',
  '@modelcontextprotocol/',
  '@nestjs/',
  '@openai/',
  '@strands',
  'react',
  'react-dom',
  'socket.io',
];
const applicationForbiddenPackagePrefixes = [
  '@dapr/',
  '@modelcontextprotocol/',
  '@nestjs/',
  '@openai/',
  '@strands',
  'socket.io',
];
const domainForbiddenNodeModules = [
  'node:child_process',
  'node:fs',
  'node:fs/promises',
  'node:http',
  'node:https',
  'node:net',
  'node:os',
  'node:path',
  'node:process',
  'node:worker_threads',
];
const applicationForbiddenNodeModules = [
  'node:child_process',
  'node:fs',
  'node:fs/promises',
  'node:http',
  'node:https',
  'node:net',
  'node:worker_threads',
];

for (const boundary of fullHexagonalBoundaries()) {
  assertDomainLayer(boundary);
  assertApplicationLayer(boundary);
}

if (warnings.length > 0) {
  console.warn('[component layer dependency] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[component layer dependency] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[component layer dependency] ok');
}

if (!strict && failures.length > 0) {
  console.warn(
    '[component layer dependency] report-only mode: failures are visible but non-blocking',
  );
  process.exitCode = 0;
}

function assertDomainLayer(boundary) {
  const root = `${boundary.currentPath}/domain`;
  for (const file of sourceFilesUnder(root)) {
    const source = readFileSync(file, 'utf8');
    for (const { specifier, line } of importSpecifiers(source)) {
      if (
        hasPackagePrefix(specifier, domainForbiddenPackagePrefixes) ||
        domainForbiddenNodeModules.includes(specifier)
      ) {
        failures.push(
          `${relativeToRoot(file)}:${line}: domain must not import framework/runtime infrastructure: ${specifier}`,
        );
      }

      if (
        importsInternalLayer(file, specifier, boundary.currentPath, [
          'application',
          'adapters',
          'composition',
        ])
      ) {
        failures.push(
          `${relativeToRoot(file)}:${line}: domain must not import outer hexagonal layer: ${specifier}`,
        );
      }

      if (importsPackageInternalLayer(specifier, ['application', 'adapters', 'composition'])) {
        warnings.push(
          `${relativeToRoot(file)}:${line}: domain imports another package internal layer: ${specifier}`,
        );
      }
    }
  }
}

function assertApplicationLayer(boundary) {
  const root = `${boundary.currentPath}/application`;
  for (const file of sourceFilesUnder(root)) {
    const source = readFileSync(file, 'utf8');
    for (const { specifier, line } of importSpecifiers(source)) {
      if (
        hasPackagePrefix(specifier, applicationForbiddenPackagePrefixes) ||
        applicationForbiddenNodeModules.includes(specifier)
      ) {
        failures.push(
          `${relativeToRoot(file)}:${line}: application must not import runtime infrastructure directly: ${specifier}`,
        );
      }

      if (
        importsInternalLayer(file, specifier, boundary.currentPath, ['adapters', 'composition'])
      ) {
        failures.push(
          `${relativeToRoot(file)}:${line}: application must depend on ports/domain, not outer layer: ${specifier}`,
        );
      }

      if (importsPackageInternalLayer(specifier, ['adapters', 'composition'])) {
        warnings.push(
          `${relativeToRoot(file)}:${line}: application imports another package outer layer: ${specifier}`,
        );
      }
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

function hasPackagePrefix(specifier, prefixes) {
  return prefixes.some(prefix => specifier === prefix || specifier.startsWith(prefix));
}

function importsInternalLayer(file, specifier, boundaryRoot, forbiddenLayers) {
  if (!specifier.startsWith('.')) return false;
  const resolved = resolve(dirname(file), specifier);
  const relativePath = relative(resolve(projectRoot, boundaryRoot), resolved);
  if (relativePath.startsWith('..')) return false;
  return forbiddenLayers.some(
    layer => relativePath === layer || relativePath.startsWith(`${layer}/`),
  );
}

function importsPackageInternalLayer(specifier, forbiddenLayers) {
  if (!specifier.startsWith('@collab/')) return false;
  return forbiddenLayers.some(
    layer => specifier.includes(`/${layer}/`) || specifier.endsWith(`/${layer}`),
  );
}
