#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const ignoredSegments = new Set(['.git', '.turbo', 'dist', 'node_modules', 'coverage']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts']);
const importPattern = /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const errors = [];

const modules = [
  {
    id: 'feature-conversation',
    root: 'core-domain/conversation',
    applicationAllowsNest: false,
  },
  {
    id: 'feature-agent-runtime',
    root: 'core-domain/agent-runtime',
    applicationAllowsNest: false,
  },
  {
    id: 'app-chat-gateway',
    root: 'apps/components/chat-gateway',
    applicationAllowsNest: false,
  },
];

for (const module of modules) {
  assertDomainLayer(module);
  assertApplicationLayer(module);
}

if (errors.length > 0) {
  console.error('Layer dependency fitness failed.');
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('Layer dependency fitness passed');

function assertDomainLayer(module) {
  for (const file of sourceFilesUnder(`${module.root}/domain`)) {
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (isFrameworkOrInfrastructureImport(specifier)) {
        error(file, `${module.id} domain must not import framework/infrastructure: ${specifier}`);
      }
      if (isInternalLayerImport(specifier, module.root, ['application', 'adapters', 'composition'])) {
        error(file, `${module.id} domain must not import outer layer: ${specifier}`);
      }
    }
  }
}

function assertApplicationLayer(module) {
  for (const file of sourceFilesUnder(`${module.root}/application`)) {
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (isInternalLayerImport(specifier, module.root, ['adapters', 'composition'])) {
        error(file, `${module.id} application must depend on ports/domain, not adapters/composition: ${specifier}`);
      }
      if (isRuntimeInfrastructureImport(specifier)) {
        error(file, `${module.id} application must not import runtime infrastructure: ${specifier}`);
      }
      if (!module.applicationAllowsNest && specifier.startsWith('@nestjs/')) {
        error(file, `${module.id} application must not depend on NestJS framework imports: ${specifier}`);
      }
    }
  }
}

function isFrameworkOrInfrastructureImport(specifier) {
  return (
    specifier.startsWith('@nestjs/') ||
    specifier.startsWith('@dapr/') ||
    specifier.startsWith('@openai/') ||
    specifier.startsWith('@strands') ||
    specifier === 'socket.io' ||
    specifier.startsWith('node:') ||
    specifier.includes('/adapters/') ||
    specifier.includes('/composition/')
  );
}

function isRuntimeInfrastructureImport(specifier) {
  return (
    specifier.startsWith('@dapr/') ||
    specifier === 'socket.io' ||
    specifier === 'node:fs' ||
    specifier === 'node:fs/promises' ||
    specifier === 'node:child_process'
  );
}

function isInternalLayerImport(specifier, moduleRoot, forbiddenLayers) {
  if (!specifier.startsWith('.')) return false;
  return forbiddenLayers.some(layer => specifier.includes(`/${layer}/`) || specifier.endsWith(`/${layer}`));
}

function sourceFilesUnder(root) {
  const abs = resolve(projectRoot, root);
  if (!existsSync(abs)) return [];
  return visit(abs);
}

function visit(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visit(path);
    if (!stat.isFile()) return [];
    return sourceExtensions.has(extname(entry)) && !entry.endsWith('.d.ts') ? [path] : [];
  });
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)]
    .map(match => match[1] ?? match[2])
    .filter(Boolean);
}

function error(file, message) {
  errors.push(`${relative(projectRoot, file)}: ${message}`);
}
