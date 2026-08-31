// @ts-check
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ciPipeline } from './definition.mjs';

/**
 * @typedef {Readonly<{
 *   cwd?: string,
 *   testCoverageDelegates?: Readonly<Record<string, Readonly<{ coverageOwner: string, testCommand: string }>>>,
 * }>} WorkspaceTestSelectionOptions
 */

/** @param {WorkspaceTestSelectionOptions} [options] */
export function workspaceTestSelection({
  cwd = process.cwd(),
  testCoverageDelegates = ciPipeline.testCoverageDelegates,
} = {}) {
  const rootPackage = readJson(resolve(cwd, 'package.json'));
  const workspaces = Array.isArray(rootPackage.workspaces)
    ? rootPackage.workspaces
    : (rootPackage.workspaces?.packages ?? []);
  const packageNames = new Set();
  const packages = new Map();
  const standaloneTestPackageNames = [];
  const coveragePackageNames = [];

  for (const workspacePath of workspaces) {
    if (workspacePath.includes('*')) {
      throw new Error(
        `workspace test selection requires an explicit workspace path: ${workspacePath}`,
      );
    }
    const packagePath = resolve(cwd, workspacePath, 'package.json');
    if (!existsSync(packagePath)) continue;
    const pkg = readJson(packagePath);
    if (!pkg.name || packageNames.has(pkg.name)) {
      throw new Error(`workspace package name is missing or duplicated: ${workspacePath}`);
    }
    packageNames.add(pkg.name);
    packages.set(pkg.name, pkg);
  }

  const delegatedTestPackageNames = new Set();
  for (const [sourceName, delegate] of Object.entries(testCoverageDelegates)) {
    if (!packages.has(sourceName)) continue;
    const testCommand = packages.get(sourceName)?.scripts?.test;
    if (testCommand !== delegate.testCommand) {
      throw new Error(
        `delegated test command drifted: ${sourceName}; expected ${delegate.testCommand}`,
      );
    }
    if (!nonEmptyScript(packages.get(delegate.coverageOwner)?.scripts?.coverage)) {
      throw new Error(
        `delegated test coverage owner does not expose coverage: ${sourceName} -> ${delegate.coverageOwner}`,
      );
    }
    delegatedTestPackageNames.add(sourceName);
  }

  for (const [packageName, pkg] of packages) {
    const hasTest = nonEmptyScript(pkg.scripts?.test);
    const hasCoverage = nonEmptyScript(pkg.scripts?.coverage);
    if (hasCoverage) coveragePackageNames.push(packageName);
    if (hasTest && !hasCoverage && !delegatedTestPackageNames.has(packageName)) {
      standaloneTestPackageNames.push(packageName);
    }
  }

  return Object.freeze({
    standaloneTestPackageNames: Object.freeze(standaloneTestPackageNames.sort()),
    coveragePackageNames: Object.freeze(coveragePackageNames.sort()),
    delegatedTestPackageNames: Object.freeze([...delegatedTestPackageNames].sort()),
  });
}

/** @param {WorkspaceTestSelectionOptions} [options] */
export function standaloneTestPackageNames(options) {
  return workspaceTestSelection(options).standaloneTestPackageNames;
}

/** @param {unknown} value */
function nonEmptyScript(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/** @param {string} filePath @returns {any} */
function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}
