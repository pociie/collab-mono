// @ts-check
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { ciPipeline } from '../../pipeline/definition.mjs';
import { parseJsonContract, turboAffectedQuerySchema } from '../../pipeline/contracts.mjs';
import { resolveAffectedContext, turboAffectedArguments } from '../../pipeline/affected.mjs';
import { run } from './run-command.mjs';

/** @typedef {ReturnType<typeof resolveAffectedContext>} AffectedResolution */
/**
 * @typedef {{ readonly kind: 'turbo-graph' }
 * | { readonly kind: 'packages', readonly names: readonly string[] }
 * | { readonly kind: 'skip', readonly reason: string }} PackageSelection
 */
/**
 * @typedef {object} RunTurboTaskOptions
 * @property {boolean} [affected]
 * @property {'expand' | 'preserve'} [globalImpactMode]
 * @property {readonly string[]} [packageNames]
 * @property {boolean} [continueOnError]
 * @property {boolean} [exitOnFailure]
 */

/**
 * @param {readonly string[]} tasks
 * @param {RunTurboTaskOptions} [options]
 */
export function runTurboTasks(
  tasks,
  {
    affected = false,
    globalImpactMode = 'expand',
    packageNames = [],
    continueOnError = false,
    exitOnFailure = true,
  } = {},
) {
  const context = affected ? resolveAffectedContext({ globalImpactMode }) : fullContext();
  const selection = selectPackages(packageNames, context);
  const affectedArgs = selectionArguments(selection, affected, context);

  if (affected && context.mode === 'full') {
    console.warn(
      `[run-turbo-task] affected base unavailable; running full ${tasks.join(', ')} (${context.reason}).`,
    );
  } else {
    console.log(
      `[run-turbo-task] mode=${context.mode} tasks=${tasks.join(',')} packages=${selectionLabel(selection)} base=${context.base ?? 'n/a'} head=${context.head ?? 'n/a'}`,
    );
  }

  if (selection.kind === 'skip') {
    console.log(`[run-turbo-task] ${selection.reason}; skipping ${tasks.join(',')}.`);
    return { status: 0, signal: null, error: null };
  }

  return run(
    'npm',
    [
      'exec',
      '--offline',
      '--',
      'turbo',
      'run',
      ...tasks,
      ...affectedArgs,
      ...(continueOnError ? ['--continue=always'] : []),
      '--cache-dir',
      ciPipeline.turboCacheDirectory,
      '--output-logs',
      'new-only',
    ],
    { exitOnFailure },
  );
}

/**
 * Guard clauses keep each selection behavior local without introducing a switch or a
 * pattern-matching dependency for three straightforward states.
 *
 * @param {PackageSelection} selection
 * @param {boolean} affected
 * @param {AffectedResolution} context
 * @returns {string[]}
 */
export function selectionArguments(selection, affected, context) {
  if (selection.kind === 'turbo-graph') {
    return affected ? turboAffectedArguments(context) : [];
  }
  if (selection.kind === 'packages') {
    return selection.names.map(packageName => `--filter=${packageName}`);
  }
  return [];
}

/**
 * @param {readonly string[]} packageNames
 * @param {AffectedResolution} context
 * @returns {PackageSelection}
 */
export function selectPackages(packageNames, context) {
  if (packageNames.length === 0) return { kind: 'turbo-graph' };
  if (context.mode !== 'affected') return { kind: 'packages', names: [...packageNames] };
  if (context.impact.classification === 'global') {
    const names = selectChangedPackageOwners(packageNames, context.changedFiles, process.cwd(), {
      behavioralSourceOnly: true,
      base: context.base,
      head: context.head,
    });
    return names.length === 0
      ? { kind: 'skip', reason: 'no selected package owns a changed file' }
      : { kind: 'packages', names };
  }

  const result = spawnSync(
    'npm',
    [
      'exec',
      '--offline',
      '--',
      'turbo',
      'query',
      'affected',
      '--packages',
      '--base',
      context.base,
      '--head',
      context.head,
    ],
    {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  if (result.error || result.status !== 0) {
    const failure = result.error?.message ?? (result.stderr.trim() || `exit ${result.status}`);
    console.warn(
      `[run-turbo-task] affected package query failed; running all selected packages: ${failure}`,
    );
    return { kind: 'packages', names: [...packageNames] };
  }

  const parsed = parseAffectedPackageNames(result.stdout);
  if (!parsed.ok) {
    console.warn(
      `[run-turbo-task] affected package query failed contract validation; running all selected packages: ${parsed.error}`,
    );
    return { kind: 'packages', names: [...packageNames] };
  }

  const names = packageNames.filter(packageName => parsed.value.has(packageName));
  if (names.length === 0) {
    return { kind: 'skip', reason: 'no selected package is affected' };
  }
  return { kind: 'packages', names };
}

/**
 * Global build-graph changes still expand typecheck, build, test, and fitness.
 * Coverage is different: its package thresholds describe a package-owned test
 * subject, so selecting every workspace would turn unrelated baseline debt
 * into a false regression. Resolve the longest workspace root for each changed
 * file and retain only selected package owners.
 *
 * @param {readonly string[]} packageNames
 * @param {readonly string[]} changedFiles
 * @param {string} [cwd]
 * @param {{ behavioralSourceOnly?: boolean, base?: string, head?: string }} [options]
 */
export function selectChangedPackageOwners(
  packageNames,
  changedFiles,
  cwd = process.cwd(),
  { behavioralSourceOnly = false, base, head } = {},
) {
  /** @type {{ workspaces?: unknown }} */
  const rootPackage = JSON.parse(readFileSync(resolve(cwd, 'package.json'), 'utf8'));
  const selected = new Set(packageNames);
  const workspacePaths = Array.isArray(rootPackage.workspaces)
    ? rootPackage.workspaces.filter(workspace => typeof workspace === 'string')
    : [];
  /** @type {{ name: string, root: string }[]} */
  const workspaces = [];
  for (const workspace of workspacePaths) {
    if (workspace.includes('*')) continue;
    const manifestPath = resolve(cwd, workspace, 'package.json');
    try {
      /** @type {{ name?: unknown }} */
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (typeof manifest.name === 'string' && selected.has(manifest.name)) {
        workspaces.push({
          name: manifest.name,
          root: normalizeRepositoryPath(relative(cwd, dirname(manifestPath))),
        });
      }
    } catch {
      // A missing or malformed workspace cannot own a selected coverage subject.
    }
  }
  workspaces.sort((left, right) => right.root.length - left.root.length);

  const owners = new Set();
  for (const changedFile of changedFiles) {
    if (
      behavioralSourceOnly &&
      !isBehavioralSourceChange(changedFile, base ?? '', head ?? '', cwd)
    ) {
      continue;
    }
    const normalized = normalizeRepositoryPath(changedFile);
    const owner = workspaces.find(
      workspace => normalized === workspace.root || normalized.startsWith(`${workspace.root}/`),
    );
    if (owner) owners.add(owner.name);
  }
  return packageNames.filter(packageName => owners.has(packageName));
}

/**
 * Coverage answers whether executable behavior changed. Tests, fixtures,
 * manifests, and documentation are verified by their own gates. For source
 * files, compare emitted JavaScript so type-only refactors do not make an
 * unrelated package-wide coverage debt look like a regression.
 *
 * @param {string} filePath
 * @param {string} base
 * @param {string} head
 * @param {string} cwd
 */
export function isBehavioralSourceChange(filePath, base, head, cwd = process.cwd()) {
  if (!isRuntimeSourcePath(filePath)) return false;
  const before = readGitFile(base, filePath, cwd);
  const after = readGitFile(head, filePath, cwd);
  if (before === null || after === null) return before !== after;
  return runtimeEmissionSignature(before, filePath) !== runtimeEmissionSignature(after, filePath);
}

/** @param {string} filePath */
function isRuntimeSourcePath(filePath) {
  const normalized = normalizeRepositoryPath(filePath);
  if (!/\.(?:[cm]?[jt]sx?)$/.test(normalized)) return false;
  if (/(?:^|\/)(?:test|tests|__tests__|fixtures|test-fixtures|resources)\//.test(normalized)) {
    return false;
  }
  return !/\.(?:test|spec|config)\.[cm]?[jt]sx?$/.test(normalized);
}

/** @param {string} ref @param {string} filePath @param {string} cwd */
function readGitFile(ref, filePath, cwd) {
  if (!ref) return null;
  const result = spawnSync('git', ['show', `${ref}:${filePath}`], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  return result.status === 0 ? result.stdout : null;
}

/** @param {string} source @param {string} filePath */
export function runtimeEmissionSignature(source, filePath) {
  const jsx = /\.tsx$/.test(filePath) ? ts.JsxEmit.ReactJSX : ts.JsxEmit.Preserve;
  const emitted = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx,
      removeComments: true,
    },
  }).outputText;
  const normalized = emitted
    .replace(/catch\s*(?:\(\s*[$\w]+\s*\))?\s*\{/g, 'catch {')
    .replace(/,\s*([}\])])/g, '$1');
  const scanner = ts.createScanner(
    ts.ScriptTarget.ES2022,
    true,
    ts.LanguageVariant.Standard,
    normalized,
  );
  const tokens = [];
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    tokens.push(scanner.getTokenText());
  }
  return tokens.join('\u0000');
}

/** @param {string} value */
function normalizeRepositoryPath(value) {
  return sep === '/' ? value : value.split(sep).join('/');
}

/**
 * @param {string} stdout
 * @returns {{ readonly ok: true, readonly value: ReadonlySet<string> } | { readonly ok: false, readonly error: string }}
 */
export function parseAffectedPackageNames(stdout) {
  const parsed = parseJsonContract(stdout, turboAffectedQuerySchema, 'Turbo affected query');
  if (!parsed.ok) return parsed;
  return {
    ok: true,
    value: new Set(parsed.value.data.affectedPackages.items.map(item => item.name)),
  };
}

/** @param {PackageSelection} selection */
function selectionLabel(selection) {
  if (selection.kind === 'turbo-graph') return 'turbo-graph';
  if (selection.kind === 'packages') return String(selection.names.length);
  return '0';
}

/** @returns {AffectedResolution} */
function fullContext() {
  return {
    mode: 'full',
    base: null,
    head: null,
    filter: null,
    reason: 'full verification requested',
    changedFiles: [],
    impact: { classification: 'unknown', reasons: ['full verification requested'] },
  };
}
