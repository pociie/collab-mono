#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const sourceRoots = [
  'apps',
  'e2e',
  'engine',
  'features',
  'scripts',
  'services',
];

const ignoredSegments = new Set([
  '.git',
  'dist',
  'node_modules',
  '.turbo',
  'coverage',
]);

const sourceExtensions = new Set([
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.mjs',
  '.js',
]);

const featurePublicSurfaces = new Map([
  [
    '@collab/feature-agent-runtime',
    new Set([
      '@collab/feature-agent-runtime/inbound',
      '@collab/feature-agent-runtime/read-model',
      '@collab/feature-agent-runtime/runtime-orchestration',
      '@collab/feature-agent-runtime/composition',
    ]),
  ],
  [
    '@collab/feature-conversation',
    new Set([
      '@collab/feature-conversation/inbound',
      '@collab/feature-conversation/read-model',
      '@collab/feature-conversation/composition',
    ]),
  ],
]);

const staticImportPattern =
  /\b(?:import|export)\b[\s\S]*?\bfrom\s+['"](@collab\/feature-(?:agent-runtime|conversation)(?:\/[^'"]+)?)['"]/g;
const dynamicImportPattern =
  /import\(\s*['"](@collab\/feature-(?:agent-runtime|conversation)(?:\/[^'"]+)?)['"]\s*\)/g;

const files = sourceRoots.flatMap(filesUnder);
const violations = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  collectFeatureImportViolations({ file, source, pattern: staticImportPattern });
  collectFeatureImportViolations({ file, source, pattern: dynamicImportPattern });
}

if (violations.length > 0) {
  console.error('Feature public import fitness failed.');
  console.error('Use only explicit feature public subpaths: inbound, read-model, runtime-orchestration, or composition.');
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log('Feature public import fitness passed');

function filesUnder(relativeRoot) {
  const root = resolve(projectRoot, relativeRoot);
  if (!existsSync(root)) return [];
  return visit(root);
}

function visit(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visit(path);
    if (!stat.isFile()) return [];
    return sourceExtensions.has(extensionOf(path)) ? [path] : [];
  });
}

function extensionOf(path) {
  const match = path.match(/(\.[cm]?[jt]sx?|\.mjs)$/);
  return match?.[1] ?? '';
}

function collectFeatureImportViolations({ file, source, pattern }) {
  for (const match of source.matchAll(pattern)) {
    const specifier = match[1];
    if (isAllowedFeaturePublicImport(specifier)) continue;
    const before = source.slice(0, match.index);
    const line = before.split(/\r?\n/).length;
    violations.push(`${relative(projectRoot, file)}:${line}: ${specifier}`);
  }
}

function isAllowedFeaturePublicImport(specifier) {
  for (const [featureRoot, allowedSubpaths] of featurePublicSurfaces) {
    if (specifier === featureRoot) return false;
    if (specifier.startsWith(`${featureRoot}/`)) {
      return allowedSubpaths.has(specifier);
    }
  }
  return true;
}
