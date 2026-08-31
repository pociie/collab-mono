import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, relative, resolve } from 'node:path';
import { moduleBoundaries } from '../../config/workspace/project-structure/module-boundary-map.mjs';

export const projectRoot = resolve('.');

export const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs']);

export const ignoredSegments = new Set([
  '.collab',
  '.git',
  '.turbo',
  '.tmp',
  'coverage',
  'dist',
  'node_modules',
  'rag_storage',
]);

const defaultRoleByLayer = new Map([
  ['config', 'workspace-config'],
  ['engine', 'shared-engine'],
  ['feature', 'core-domain'],
  ['service', 'generic-subdomain-service'],
  ['app-service', 'runtime-app'],
  ['infra', 'runtime-infra'],
  ['supporting-app', 'supporting-domain'],
  ['web-lib', 'web-lib'],
  ['web-app', 'web-app'],
  ['tool', 'tool'],
  ['test', 'test'],
]);

const defaultShapeByLayer = new Map([
  ['config', 'config'],
  ['engine', 'engine'],
  ['feature', 'full-hexagonal'],
  ['service', 'full-hexagonal'],
  ['app-service', 'runtime-app'],
  ['infra', 'infra'],
  ['supporting-app', 'supporting-app'],
  ['web-lib', 'web-lib'],
  ['web-app', 'web-app'],
  ['tool', 'tool'],
  ['test', 'test'],
]);

export function governanceBoundaries() {
  return moduleBoundaries.map(boundary => {
    const metadata = boundary.governance ?? {};
    return {
      ...boundary,
      role:
        metadata.role ?? boundary.role ?? defaultRoleByLayer.get(boundary.layer) ?? 'unclassified',
      shape:
        metadata.shape ??
        boundary.shape ??
        defaultShapeByLayer.get(boundary.layer) ??
        'unclassified',
      shapePolicy: metadata.shapePolicy ?? boundary.shapePolicy ?? {},
      publicSurfacePolicy: {
        allowRootImports: boundary.layer !== 'feature',
        ...(boundary.publicSurfacePolicy ?? {}),
        ...(metadata.publicSurfacePolicy ?? {}),
      },
      packageExportPolicy: metadata.packageExportPolicy ?? boundary.packageExportPolicy ?? {},
      compositionSurfacePolicy:
        metadata.compositionSurfacePolicy ?? boundary.compositionSurfacePolicy ?? {},
      rootFacadePolicy: metadata.rootFacadePolicy ?? boundary.rootFacadePolicy ?? {},
      contextMapPolicy: metadata.contextMapPolicy ?? boundary.contextMapPolicy ?? {},
      repositoryBands: metadata.repositoryBands ?? boundary.repositoryBands,
      packageNamePrefixes: metadata.packageNamePrefixes ?? boundary.packageNamePrefixes,
    };
  });
}

export function isComponentModule(boundary) {
  return boundary.currentPath.startsWith('apps/components/');
}

export function isCoreDomain(boundary) {
  return boundary.role === 'core-domain';
}

export function isGenericSubDomain(boundary) {
  return boundary.role === 'generic-subdomain-service';
}

export function isSupportingDomain(boundary) {
  return boundary.role === 'supporting-domain';
}

export function isTool(boundary) {
  return boundary.role === 'tool';
}

export function isWeb(boundary) {
  return boundary.role === 'web-app' || boundary.role === 'web-lib';
}

export function isIntentionallyThin(boundary) {
  return boundary.shape !== 'full-hexagonal';
}

export function componentBoundaries() {
  return governanceBoundaries().filter(isComponentModule);
}

export function fullHexagonalBoundaries() {
  return governanceBoundaries().filter(boundary => boundary.shape === 'full-hexagonal');
}

export function boundaryByPath() {
  return new Map(governanceBoundaries().map(boundary => [boundary.currentPath, boundary]));
}

export function sourceFilesUnder(relativeRoot, extensions = sourceExtensions) {
  const root = resolve(projectRoot, relativeRoot);
  if (!existsSync(root)) return [];
  return visit(root, extensions);
}

export function filesUnder(relativeRoot, predicate) {
  const root = resolve(projectRoot, relativeRoot);
  if (!existsSync(root)) return [];
  return visitAll(root).filter(file => predicate(file));
}

export function readJson(relativePath) {
  return JSON.parse(readFileSync(resolve(projectRoot, relativePath), 'utf8'));
}

export function relativeToRoot(path) {
  return relative(projectRoot, path);
}

function visit(directory, extensions) {
  return visitAll(directory).filter(
    file => extensions.has(extname(file)) && !file.endsWith('.d.ts'),
  );
}

function visitAll(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visitAll(path);
    if (!stat.isFile()) return [];
    return [path];
  });
}
