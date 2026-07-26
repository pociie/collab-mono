#!/usr/bin/env node

import { existsSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import process from 'node:process';
import {
  fullHexagonalBoundaries,
  ignoredSegments,
  projectRoot,
  relativeToRoot,
  sourceExtensions,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const requiredRootFiles = new Set(['package.json', 'tsconfig.json', 'index.ts']);
const requiredRootDirectories = new Set(['domain', 'application', 'adapters', 'composition']);
const baseAllowedRootFiles = new Set([
  'README.md',
  'package.json',
  'tsconfig.json',
  'index.ts',
  'inbound.ts',
  'read-model.ts',
  'runtime-orchestration.ts',
  'vitest.config.ts',
]);
const baseAllowedRootDirectories = new Set([
  'adapters',
  'application',
  'client',
  'composition',
  'cqrs',
  'docs',
  'domain',
  'fitness',
  'providers',
  'rsc',
  'scripts',
  'styles',
  'test',
]);
const applicationAllowedDirectories = new Set(['ports', 'use-cases']);
const adapterAllowedDirectories = new Set(['inbound', 'outbound']);

for (const boundary of fullHexagonalBoundaries()) {
  assertFullHexagonalShape(boundary);
}

if (warnings.length > 0) {
  console.warn('[component hexagonal shape] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[component hexagonal shape] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[component hexagonal shape] ok');
}

if (!strict && failures.length > 0) {
  console.warn(
    '[component hexagonal shape] report-only mode: failures are visible but non-blocking',
  );
  process.exitCode = 0;
}

function assertFullHexagonalShape(boundary) {
  const root = resolve(projectRoot, boundary.currentPath);
  if (!existsSync(root)) {
    failures.push(`${boundary.currentPath}: boundary root does not exist`);
    return;
  }

  for (const file of requiredRootFiles) {
    if (!existsSync(resolve(root, file))) {
      failures.push(`${boundary.currentPath}: missing required root file: ${file}`);
    }
  }
  for (const directory of requiredRootDirectories) {
    if (!existsSync(resolve(root, directory))) {
      failures.push(`${boundary.currentPath}: missing required hexagonal directory: ${directory}`);
    }
  }

  assertRootEntries(boundary, root);
  assertChildDirectories(boundary, 'application', applicationAllowedDirectories);
  assertChildDirectories(boundary, 'adapters', adapterAllowedDirectories);
  assertPortsShape(boundary);
  assertDomainConceptIndexes(boundary);
}

function assertRootEntries(boundary, root) {
  const allowedRootFiles = new Set([
    ...baseAllowedRootFiles,
    ...(boundary.shapePolicy.allowedRootFiles ?? []),
  ]);
  const allowedRootDirectories = new Set([
    ...baseAllowedRootDirectories,
    ...(boundary.shapePolicy.allowedRootDirectories ?? []),
  ]);
  for (const entry of readdirSync(root)) {
    if (ignoredSegments.has(entry)) continue;
    const path = resolve(root, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (!allowedRootDirectories.has(entry)) {
        warnings.push(`${boundary.currentPath}: unexpected root directory: ${entry}`);
      }
      continue;
    }
    if (!stat.isFile()) continue;
    if (!allowedRootFiles.has(entry)) {
      warnings.push(`${boundary.currentPath}: unexpected root file: ${entry}`);
    }
  }
}

function assertChildDirectories(boundary, child, allowed) {
  const root = resolve(projectRoot, boundary.currentPath, child);
  if (!existsSync(root)) return;
  const policyAllowed = new Set([
    ...allowed,
    ...(boundary.shapePolicy.allowedChildDirectories?.[child] ?? []),
  ]);
  for (const entry of readdirSync(root)) {
    const path = resolve(root, entry);
    if (statSync(path).isDirectory() && !policyAllowed.has(entry)) {
      warnings.push(`${relativeToRoot(root)}: unexpected child directory: ${entry}`);
    }
  }
}

function assertPortsShape(boundary) {
  const portsRoot = resolve(projectRoot, boundary.currentPath, 'application/ports');
  if (!existsSync(portsRoot)) return;
  const optionalDirections = new Set(boundary.shapePolicy.optionalPortDirections ?? []);
  for (const direction of ['inbound', 'outbound']) {
    if (optionalDirections.has(direction)) continue;
    if (!existsSync(resolve(portsRoot, direction))) {
      warnings.push(
        `${boundary.currentPath}/application/ports: missing ${direction}/; keep only if this module intentionally has no ${direction} ports yet`,
      );
    }
  }
}

function assertDomainConceptIndexes(boundary) {
  const domainRoot = resolve(projectRoot, boundary.currentPath, 'domain');
  if (!existsSync(domainRoot)) return;
  for (const concept of readdirSync(domainRoot)) {
    const conceptPath = resolve(domainRoot, concept);
    if (!statSync(conceptPath).isDirectory()) continue;
    const sourceFiles = readdirSync(conceptPath).filter(
      entry => sourceExtensions.has(extname(entry)) && !entry.endsWith('.d.ts'),
    );
    if (sourceFiles.length > 0 && !sourceFiles.includes('index.ts')) {
      warnings.push(
        `${relativeToRoot(conceptPath)}: domain concept has source files but no index.ts aggregate boundary`,
      );
    }
  }
}
