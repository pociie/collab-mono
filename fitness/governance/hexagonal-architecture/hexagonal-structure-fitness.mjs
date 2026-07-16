#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs']);
const ignoredSegments = new Set(['.git', '.turbo', 'dist', 'node_modules', 'coverage', 'rag_storage']);
const importPattern = /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const coreFeatures = [
  {
    id: 'conversation',
    root: 'core-domain/conversation',
    packageName: '@collab/feature-conversation',
    allowedRootFiles: new Set([
      'README.md',
      'package.json',
      'tsconfig.json',
      'index.ts',
      'inbound.ts',
      'read-model.ts',
      'vitest.config.ts',
    ]),
    allowedRootDirectories: new Set([
      'adapters',
      'application',
      'composition',
      'domain',
      'fitness',
      'test',
    ]),
    legacyRootFiles: new Set(),
  },
  {
    id: 'agent-runtime',
    root: 'core-domain/agent-runtime',
    packageName: '@collab/feature-agent-runtime',
    allowedRootFiles: new Set([
      'README.md',
      'package.json',
      'tsconfig.json',
      'index.ts',
      'inbound.ts',
      'read-model.ts',
      'runtime-orchestration.ts',
      'vitest.config.ts',
    ]),
    allowedRootDirectories: new Set([
      'adapters',
      'application',
      'composition',
      'domain',
      'fitness',
      'test',
    ]),
    legacyRootFiles: new Set(),
  },
];

const appModules = [
  {
    id: 'chat-gateway',
    root: 'apps/components/chat-gateway',
    allowedRootFiles: new Set([
      'README.md',
      'app.module.ts',
      'cli.ts',
      'main.ts',
      'nodemon.json',
      'package.json',
      'paired-evidence-cli.ts',
      'socket-evidence-cli.ts',
      'tsconfig.json',
      'vite.rsc.config.ts',
      'vitest.config.ts',
    ]),
    allowedRootDirectories: new Set([
      'adapters',
      'application',
      'composition',
      'docs',
      'domain',
      'fitness',
    ]),
    applicationDirectories: new Set([
      'ports',
      'use-cases',
    ]),
    adapterDirectories: new Set([
      'inbound',
      'outbound',
    ]),
  },
];

const errors = [];
const warnings = [];
const legacyPublicSurfaces = new Map([
  ['@collab/feature-conversation', new Set([
    'chat-session',
    'coordination',
    'compat',
    'engine',
    'openai',
    'routing',
    'ui',
    'workflow',
    'composition/index',
  ])],
  ['@collab/feature-agent-runtime', new Set([
    'agent-configuration',
    'engine',
    'model-execution',
    'session-store',
    'ui',
    'worker',
    'workflow-events',
    'workflow-planning',
  ])],
]);

main();

function main() {
  for (const feature of coreFeatures) {
    assertFeatureStructure(feature);
  }
  for (const app of appModules) {
    assertAppStructure(app);
  }
  assertNoFeatureMutualDependency();
  assertNoConsumerDeepImports();
  assertNoLegacyPublicSurfaceConsumers();

  if (warnings.length > 0) {
    console.warn('[hexagonal-structure] warnings');
    console.warn(warnings.join('\n'));
  }
  if (errors.length > 0) {
    console.error('[hexagonal-structure] failed');
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('[hexagonal-structure] ok');
}

function assertFeatureStructure(feature) {
  for (const required of ['index.ts', 'inbound.ts', 'read-model.ts', 'composition/index.ts']) {
    if (!existsSync(absolute(`${feature.root}/${required}`))) {
      error(feature.root, `missing required public surface: ${required}`);
    }
  }
  assertRootEntries({
    moduleId: feature.id,
    root: feature.root,
    allowedFiles: feature.allowedRootFiles,
    allowedDirectories: feature.allowedRootDirectories,
  });
  assertRootFacade(feature);
  assertPackageExports(feature);
  assertDomainConceptIndexes(feature);
  warnLegacyRootFiles(feature);
}

function assertAppStructure(app) {
  assertRootEntries({
    moduleId: app.id,
    root: app.root,
    allowedFiles: app.allowedRootFiles,
    allowedDirectories: app.allowedRootDirectories,
  });
  for (const required of [
    'application/ports',
    'application/use-cases',
    'adapters/inbound',
    'adapters/outbound',
    'composition',
    'domain',
  ]) {
    if (!existsSync(absolute(`${app.root}/${required}`))) {
      error(app.root, `missing required hexagonal directory: ${required}`);
    }
  }
  if (existsSync(absolute(`${app.root}/application/orchestration`))) {
    error(`${app.root}/application`, 'application/orchestration is forbidden; use application/use-cases or domain concepts');
  }
  assertChildDirectoryAllowlist(`${app.root}/application`, app.applicationDirectories);
  assertChildDirectoryAllowlist(`${app.root}/adapters`, app.adapterDirectories);
  assertDomainConceptIndexes(app);
}

function assertRootEntries(input) {
  const root = absolute(input.root);
  if (!existsSync(root)) {
    error(input.root, 'module root does not exist');
    return;
  }
  for (const entry of readdirSync(root)) {
    if (ignoredSegments.has(entry)) continue;
    const path = resolve(root, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (!input.allowedDirectories.has(entry)) {
        error(input.root, `unexpected root directory: ${entry}`);
      }
      continue;
    }
    if (!stat.isFile()) continue;
    if (!input.allowedFiles.has(entry)) {
      error(input.root, `unexpected root file: ${entry}`);
    }
  }
}

function assertRootFacade(feature) {
  const indexPath = `${feature.root}/index.ts`;
  const source = read(indexPath);
  if (!source) return;
  const forbidden = [
    './domain/',
    './application/',
    './adapters/',
    './runtime-orchestration',
    './chat-session',
    './routing',
    './coordination',
  ];
  for (const token of forbidden) {
    if (source.includes(token)) {
      error(indexPath, `root index.ts must not export internal or legacy surface: ${token}`);
    }
  }
}

function assertPackageExports(feature) {
  const packageJsonPath = `${feature.root}/package.json`;
  const packageJson = readJson(packageJsonPath);
  if (!packageJson) return;
  const exportsMap = packageJson.exports ?? {};
  const allowedExports = feature.id === 'agent-runtime'
    ? ['.', './inbound', './read-model', './runtime-orchestration', './composition']
    : ['.', './inbound', './read-model', './composition'];
  for (const required of allowedExports) {
    if (!Object.hasOwn(exportsMap, required)) {
      error(packageJsonPath, `missing package export: ${required}`);
    }
  }
  const legacyExports = Object.keys(exportsMap).filter(key => !allowedExports.includes(key));
  if (legacyExports.length > 0) {
    error(packageJsonPath, `unexpected package exports: ${legacyExports.join(', ')}; expose only ${allowedExports.join(', ')}`);
  }
}

function assertDomainConceptIndexes(module) {
  const domainRoot = absolute(`${module.root}/domain`);
  if (!existsSync(domainRoot)) return;
  for (const concept of readdirSync(domainRoot)) {
    if (ignoredSegments.has(concept)) continue;
    const conceptPath = resolve(domainRoot, concept);
    if (!statSync(conceptPath).isDirectory()) continue;
    const files = readdirSync(conceptPath).filter(entry => sourceExtensions.has(extname(entry)));
    if (files.length === 0) continue;
    if (!files.includes('index.ts')) {
      warn(relative(projectRoot, conceptPath), 'domain concept has source files but no index.ts aggregate boundary');
    }
  }
}

function warnLegacyRootFiles(feature) {
  for (const file of feature.legacyRootFiles) {
    if (existsSync(absolute(`${feature.root}/${file}`))) {
      warn(`${feature.root}/${file}`, 'legacy public root file remains; migrate consumers to inbound/read-model/runtime-orchestration/composition');
    }
  }
}

function assertChildDirectoryAllowlist(root, allowed) {
  const abs = absolute(root);
  if (!existsSync(abs)) return;
  for (const entry of readdirSync(abs)) {
    if (ignoredSegments.has(entry)) continue;
    const path = resolve(abs, entry);
    if (statSync(path).isDirectory() && !allowed.has(entry)) {
      error(root, `unexpected child directory: ${entry}`);
    }
  }
}

function assertNoFeatureMutualDependency() {
  const pairs = [
    {
      fromRoot: 'core-domain/conversation',
      forbiddenPackage: '@collab/feature-agent-runtime',
      message: 'conversation must not import agent-runtime',
    },
    {
      fromRoot: 'core-domain/agent-runtime',
      forbiddenPackage: '@collab/feature-conversation',
      message: 'agent-runtime must not import conversation',
    },
  ];
  for (const pair of pairs) {
    for (const file of sourceFilesUnder(pair.fromRoot)) {
      const source = readFileSync(absolute(file), 'utf8');
      for (const specifier of importSpecifiers(source)) {
        if (specifier === pair.forbiddenPackage || specifier.startsWith(`${pair.forbiddenPackage}/`)) {
          error(file, `${pair.message}: ${specifier}`);
        }
      }
    }
  }
}

function assertNoConsumerDeepImports() {
  const consumerRoots = [
    'apps',
    'e2e',
    'services',
    'core-domain/team-collaboration',
    'core-domain/workspace',
  ];
  const forbidden = [
    /^@collab\/feature-conversation\/(?:domain|application|adapters)(?:\/|$)/,
    /^@collab\/feature-agent-runtime\/(?:domain|application|adapters)(?:\/|$)/,
  ];
  for (const root of consumerRoots) {
    for (const file of sourceFilesUnder(root)) {
      const source = readFileSync(absolute(file), 'utf8');
      for (const specifier of importSpecifiers(source)) {
        if (forbidden.some(pattern => pattern.test(specifier))) {
          error(file, `consumer must use feature public surface instead of deep import: ${specifier}`);
        }
      }
    }
  }
}

function assertNoLegacyPublicSurfaceConsumers() {
  const consumerRoots = [
    'apps',
    'e2e',
    'scripts',
    'core-domain/team-collaboration',
    'core-domain/workspace',
    'services',
  ];
  for (const root of consumerRoots) {
    for (const file of sourceFilesUnder(root)) {
      const source = readFileSync(absolute(file), 'utf8');
      for (const specifier of importSpecifiers(source)) {
        const legacy = legacyPublicSurfaceFor(specifier);
        if (!legacy) continue;
        error(file, `imports legacy feature public surface ${legacy}; use inbound/read-model/runtime-orchestration/composition`);
      }
    }
  }
}

function legacyPublicSurfaceFor(specifier) {
  for (const [packageName, surfaces] of legacyPublicSurfaces.entries()) {
    if (!specifier.startsWith(`${packageName}/`)) continue;
    const subpath = specifier.slice(packageName.length + 1);
    if (surfaces.has(subpath)) return specifier;
  }
  return undefined;
}

function sourceFilesUnder(root) {
  const abs = absolute(root);
  if (!existsSync(abs)) return [];
  return visit(abs).map(file => relative(projectRoot, file));
}

function visit(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (ignoredSegments.has(entry.name)) return [];
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return visit(path);
    if (!entry.isFile()) return [];
    return sourceExtensions.has(extname(entry.name)) && !entry.name.endsWith('.d.ts') ? [path] : [];
  });
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => match[1] ?? match[2])
    .filter(Boolean);
}

function read(path) {
  const abs = absolute(path);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : '';
}

function readJson(path) {
  const source = read(path);
  return source ? JSON.parse(source) : undefined;
}

function absolute(path) {
  return resolve(projectRoot, path);
}

function error(path, message) {
  errors.push(`${path}: ${message}`);
}

function warn(path, message) {
  warnings.push(`${path}: ${message}`);
}
