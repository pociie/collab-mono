// @ts-check
import { spawnSync } from 'node:child_process';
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
