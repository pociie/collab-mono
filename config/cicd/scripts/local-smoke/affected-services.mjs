import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { moduleBoundaries } from '../../../project-structure/module-boundary-map.mjs';
import { expandServiceSelection } from './local-service-common.mjs';

const GLOBAL_RUNTIME_FILES = new Set([
  'package.json',
  'package-lock.json',
  'turbo.json',
  'tsconfig.json',
  'tsconfig.base.json',
]);

const GLOBAL_RUNTIME_PREFIXES = [
  'config/build/',
  'config/cicd/env/',
  'config/cicd/scripts/local-smoke/',
  'config/deploy/targets/',
];

export function loadWorkspaceDependencyGraph(cwd = process.cwd()) {
  const rootPackage = readJson(path.join(cwd, 'package.json'));
  const graph = new Map();
  for (const workspacePath of rootPackage.workspaces ?? []) {
    const packagePath = path.join(cwd, workspacePath, 'package.json');
    if (!existsSync(packagePath)) continue;
    const manifest = readJson(packagePath);
    if (typeof manifest.name !== 'string' || manifest.name.length === 0) continue;
    graph.set(
      manifest.name,
      new Set([
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.devDependencies ?? {}),
        ...Object.keys(manifest.optionalDependencies ?? {}),
        ...Object.keys(manifest.peerDependencies ?? {}),
      ]),
    );
  }
  return graph;
}

export function resolveAffectedServices({
  changedFiles,
  target,
  workspaceGraph = loadWorkspaceDependencyGraph(),
}) {
  const normalizedFiles = [...new Set(changedFiles.map(normalizePath).filter(Boolean))].sort();
  const allServiceIds = target.services.map(service => service.id);
  const reasons = [];

  const globalFiles = normalizedFiles.filter(isGlobalRuntimeFile);
  if (globalFiles.length > 0) {
    return Object.freeze({
      mode: 'all',
      changedFiles: Object.freeze(normalizedFiles),
      changedPackages: Object.freeze([]),
      serviceIds: Object.freeze(allServiceIds),
      reasons: Object.freeze(globalFiles.map(file => `global-runtime:${file}`)),
    });
  }

  const changedPackages = new Set();
  for (const file of normalizedFiles) {
    if (file === '.env.example' || isDocumentationOnly(file)) continue;
    if (file === '.env' || file.startsWith('.env.')) {
      return Object.freeze({
        mode: 'all',
        changedFiles: Object.freeze(normalizedFiles),
        changedPackages: Object.freeze([]),
        serviceIds: Object.freeze(allServiceIds),
        reasons: Object.freeze([`runtime-environment:${file}`]),
      });
    }

    const boundary = boundaryForFile(file);
    if (boundary) {
      changedPackages.add(boundary.packageName);
      continue;
    }
    if (file.startsWith('apps/') || file.startsWith('shared/')) {
      return Object.freeze({
        mode: 'all',
        changedFiles: Object.freeze(normalizedFiles),
        changedPackages: Object.freeze([...changedPackages].sort()),
        serviceIds: Object.freeze(allServiceIds),
        reasons: Object.freeze([`unmapped-runtime:${file}`]),
      });
    }
  }

  const selected = [];
  for (const service of target.services) {
    if (typeof service.package !== 'string') continue;
    const dependencies = dependencyClosure(service.package, workspaceGraph);
    if ([...changedPackages].some(packageName => dependencies.has(packageName))) {
      selected.push(service.id);
      reasons.push(`${service.id}:${service.package}`);
    }
  }

  const serviceIds = expandServiceSelection(target, selected);
  return Object.freeze({
    mode: serviceIds.length > 0 ? 'selected' : 'none',
    changedFiles: Object.freeze(normalizedFiles),
    changedPackages: Object.freeze([...changedPackages].sort()),
    serviceIds: Object.freeze(serviceIds),
    reasons: Object.freeze(reasons),
  });
}

function dependencyClosure(packageName, graph) {
  const visited = new Set();
  const pending = [packageName];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    for (const dependency of graph.get(current) ?? []) {
      if (graph.has(dependency) && !visited.has(dependency)) pending.push(dependency);
    }
  }
  return visited;
}

function boundaryForFile(file) {
  return [...moduleBoundaries]
    .sort((left, right) => right.currentPath.length - left.currentPath.length)
    .find(boundary => file === boundary.currentPath || file.startsWith(`${boundary.currentPath}/`));
}

function isGlobalRuntimeFile(file) {
  return (
    GLOBAL_RUNTIME_FILES.has(file) ||
    GLOBAL_RUNTIME_PREFIXES.some(prefix => file.startsWith(prefix))
  );
}

function isDocumentationOnly(file) {
  return (
    file.endsWith('.md') ||
    file.startsWith('docs/') ||
    file.startsWith('artifacts/') ||
    file.startsWith('.collab/')
  );
}

function normalizePath(file) {
  return String(file).trim().replaceAll('\\', '/').replace(/^\.\//, '');
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}
