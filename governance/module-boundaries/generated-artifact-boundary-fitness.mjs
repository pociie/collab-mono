#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import {
  filesUnder,
  governanceBoundaries,
  readJson,
  relativeToRoot,
  sourceExtensions,
  sourceFilesUnder,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

const generatedPathSegments = new Set([
  '.collab.artifact',
  '.tmp',
  '.turbo',
  'coverage',
  'dist',
  'node_modules',
]);
const generatedReferenceTokens = [
  '.collab.artifact/',
  '.collab/artifacts/',
  '.tmp/',
  '.turbo/',
  'coverage/',
  'dist/',
];
const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

assertBoundaryMapDoesNotPointAtGeneratedOutput();
assertPackageWorkspacesDoNotPointAtGeneratedOutput();
assertTsconfigReferencesDoNotPointAtGeneratedOutput();
assertSourceDoesNotImportGeneratedOutput();
assertLegacyPersonalAgentArtifactsAreRetired();
warnGeneratedReferencesInActiveDocs();

if (warnings.length > 0) {
  console.warn('[generated artifact boundary] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[generated artifact boundary] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[generated artifact boundary] ok');
}

if (!strict && failures.length > 0) {
  console.warn(
    '[generated artifact boundary] report-only mode: failures are visible but non-blocking',
  );
  process.exitCode = 0;
}

function assertBoundaryMapDoesNotPointAtGeneratedOutput() {
  for (const boundary of governanceBoundaries()) {
    for (const field of ['currentPath', 'targetPath']) {
      if (hasGeneratedSegment(boundary[field])) {
        failures.push(
          `module-boundary-map.mjs: ${boundary.key}.${field} points at generated output: ${boundary[field]}`,
        );
      }
    }
  }
}

function assertPackageWorkspacesDoNotPointAtGeneratedOutput() {
  if (!existsSync('package.json')) return;
  const rootManifest = readJson('package.json');
  for (const workspace of rootManifest.workspaces ?? []) {
    if (typeof workspace !== 'string') continue;
    if (hasGeneratedSegment(workspace)) {
      failures.push(`package.json: workspace points at generated output: ${workspace}`);
    }
  }
}

function assertTsconfigReferencesDoNotPointAtGeneratedOutput() {
  for (const tsconfig of filesUnder('.', file => file.endsWith('tsconfig.json'))) {
    const relativePath = relativeToRoot(tsconfig);
    const manifest = readJson(relativePath);
    for (const reference of manifest.references ?? []) {
      if (typeof reference.path !== 'string') continue;
      if (hasGeneratedSegment(reference.path)) {
        failures.push(
          `${relativePath}: project reference points at generated output: ${reference.path}`,
        );
      }
    }
  }
}

function assertSourceDoesNotImportGeneratedOutput() {
  for (const file of ['apps', 'shared', 'config', 'governance', 'e2e'].flatMap(root =>
    sourceFilesUnder(root, sourceExtensions),
  )) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1] ?? match[2];
      if (!specifier) continue;
      if (generatedReferenceTokens.some(token => specifier.includes(token))) {
        const line = source.slice(0, match.index).split(/\r?\n/).length;
        failures.push(
          `${relativeToRoot(file)}:${line}: source import points at generated output: ${specifier}`,
        );
      }
    }
  }
}

function assertLegacyPersonalAgentArtifactsAreRetired() {
  const legacyRoot = '.collab.artifact/agents/personal';
  if (existsSync(legacyRoot)) {
    failures.push(
      `${legacyRoot}: reusable personal agent definitions must live under artifacts/agents`,
    );
  }

  for (const file of ['apps', 'shared', 'config'].flatMap(root =>
    sourceFilesUnder(root, sourceExtensions),
  )) {
    if (/\.(?:test|spec)\.[^.]+$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (
      source.includes('.collab.artifact/agents') ||
      /['"]\.collab\.artifact['"]\s*,\s*['"]agents['"]/.test(source) ||
      source.includes('.collab/artifacts/agents') ||
      /['"]\.collab['"]\s*,\s*['"]artifacts['"]\s*,\s*['"]agents['"]/.test(source)
    ) {
      failures.push(
        `${relativeToRoot(file)}: source must not read or write reusable agents under generated .collab roots`,
      );
    }
  }
}

function warnGeneratedReferencesInActiveDocs() {
  for (const file of filesUnder(
    'docs',
    path =>
      path.endsWith('.md') &&
      (relativeToRoot(path).startsWith('docs/architecture/') ||
        relativeToRoot(path).startsWith('docs/operations/')),
  )) {
    const source = readFileSync(file, 'utf8');
    const lines = source.split(/\r?\n/);
    for (const token of generatedReferenceTokens) {
      for (const [index, line] of lines.entries()) {
        if (!line.includes(token) || isAllowedGeneratedDocReference(line)) continue;
        warnings.push(
          `${relativeToRoot(file)}:${index + 1}: active architecture/operation doc references generated output token ${token}`,
        );
      }
    }
  }
}

function isAllowedGeneratedDocReference(line) {
  return /\b(generated|run-managed|evidence|not source|outside source roots|excluded|keep generated|생성)\b/i.test(
    line,
  );
}

function hasGeneratedSegment(path) {
  const normalized = path.replaceAll('\\', '/').replace(/^\.\//, '');
  if (
    normalized === '.collab/artifacts' ||
    normalized.startsWith('.collab/artifacts/') ||
    normalized.includes('/.collab/artifacts/')
  ) {
    return true;
  }
  return normalized
    .split(/[\\/]+/)
    .filter(Boolean)
    .some(segment => generatedPathSegments.has(segment));
}
