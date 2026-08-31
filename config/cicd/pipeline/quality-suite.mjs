// @ts-check
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { z } from 'zod';
import { resolveAffectedContext } from './affected.mjs';
import { errorMessage } from './contracts.mjs';
import { executionStep } from './execution-program.mjs';

const CICD_ROOT = 'config/cicd';

export const cicdCommandSchema = z
  .array(z.string())
  .min(1)
  .refine(([executable]) => Boolean(executable), 'command executable must not be empty');

export const cicdStepSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9-]*$/),
    command: cicdCommandSchema,
  })
  .strict();

export const cicdWorkflowSchema = z
  .object({
    schemaVersion: z.literal('collab-ci-command-workflow/v1'),
    id: z.string().regex(/^[a-z][a-z0-9-]*$/),
    steps: z.array(cicdStepSchema).min(1),
  })
  .strict();

export const cicdStepResultSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('completed'),
    exitCode: z.number().int(),
  }),
  z.object({
    kind: z.literal('failed-to-start'),
    error: z.string().min(1),
  }),
]);

/** @typedef {{ readonly id: string, readonly command: readonly string[] }} CicdStep */
/** @typedef {{ readonly id: string, readonly command: readonly string[] }} CicdStepDefinition */
/** @typedef {{ readonly kind: 'passed', readonly id: string }} PassedCicdCheck */
/** @typedef {{ readonly kind: 'failed', readonly id: string, readonly reason: string }} FailedCicdCheck */
/** @typedef {PassedCicdCheck | FailedCicdCheck} CicdCheckResult */
/**
 * @typedef {object} CicdWorkflow
 * @property {'collab-ci-command-workflow/v1'} schemaVersion
 * @property {string} id
 * @property {readonly CicdStep[]} steps
 */
/**
 * @typedef {object} CicdWorkflowDefinition
 * @property {'collab-ci-command-workflow/v1'} schemaVersion
 * @property {string} id
 * @property {readonly CicdStepDefinition[]} steps
 */

/**
 * Define one command step with a runtime-validated, immutable contract.
 *
 * @param {CicdStepDefinition} definition
 * @returns {Readonly<CicdStep>}
 */
export function defineCicdStep(definition) {
  const step = cicdStepSchema.parse({ ...definition, command: [...definition.command] });
  return Object.freeze({ ...step, command: Object.freeze(step.command) });
}

/**
 * Compose named steps into an immutable workflow and reject ambiguous step IDs.
 *
 * @param {CicdWorkflowDefinition} definition
 * @returns {Readonly<CicdWorkflow>}
 */
export function defineCicdWorkflow(definition) {
  const workflow = cicdWorkflowSchema.parse({
    ...definition,
    steps: definition.steps.map(step => ({ ...step, command: [...step.command] })),
  });
  const stepIds = workflow.steps.map(step => step.id);
  if (new Set(stepIds).size !== stepIds.length) {
    throw new Error(`CI/CD workflow ${workflow.id} contains duplicate step IDs`);
  }
  return Object.freeze({
    ...workflow,
    steps: Object.freeze(workflow.steps.map(step => defineCicdStep(step))),
  });
}

/**
 * Interpret an execution boundary value as a total, immutable domain result.
 * This function performs no logging or process mutation, so policy about a
 * failed check can be tested independently from command execution.
 *
 * @param {string} id
 * @param {unknown} execution
 * @returns {CicdCheckResult}
 */
export function evaluateCicdStepResult(id, execution) {
  const parsed = cicdStepResultSchema.safeParse(execution);
  if (!parsed.success) return failedCheck(id, 'returned a malformed execution result');
  if (parsed.data.kind === 'failed-to-start') {
    return failedCheck(id, `could not start: ${parsed.data.error}`);
  }
  if (parsed.data.exitCode !== 0) {
    return failedCheck(id, `exited with code ${parsed.data.exitCode}`);
  }
  return Object.freeze({ kind: 'passed', id });
}

/**
 * @param {CicdCheckResult} result
 * @returns {result is FailedCicdCheck}
 */
export function isFailedCicdCheck(result) {
  return result.kind === 'failed';
}

/**
 * Build the hermetic CI/CD quality workflow from owned paths. Unit tests are
 * discovered by convention so adding a `*.test.mjs` file cannot silently miss
 * the quality gate.
 *
 * @param {string} [repositoryRoot]
 */
export function createCicdQualityWorkflow(repositoryRoot = process.cwd()) {
  const unitTestPaths = collectCicdUnitTestPaths(repositoryRoot);
  if (unitTestPaths.length === 0) {
    throw new Error('CI/CD unit test discovery returned no files');
  }

  return defineCicdWorkflow({
    schemaVersion: 'collab-ci-command-workflow/v1',
    id: 'cicd-quality',
    steps: [
      {
        id: 'cicd-typecheck',
        command: [
          'npm',
          'exec',
          '--offline',
          '--',
          'tsc',
          '--project',
          `${CICD_ROOT}/tsconfig.json`,
        ],
      },
      {
        id: 'cicd-unit-tests',
        command: ['node', '--test', ...unitTestPaths],
      },
    ],
  });
}

/**
 * Materialize repository quality as ordinary execution steps. The caller
 * supplies only stable infrastructure ports; quality, formatting, and lint
 * policy remain reusable composition rather than runtime capability keys.
 *
 * @typedef {Readonly<{
 *   runCommand: (command: string, args: readonly string[], options?: { exitOnFailure?: boolean }) => unknown,
 *   runWorkspaceTasks: (tasks: readonly string[], options?: { affected?: boolean, packageNames?: readonly string[], continueOnError?: boolean, exitOnFailure?: boolean }) => unknown,
 * }>} QualityExecutionRuntime
 * @param {{ readonly affected?: boolean }} [options]
 * @returns {readonly import('./execution-program.mjs').ExecutionStep<QualityExecutionRuntime>[]}
 */
export function createCicdQualityExecutionSteps({ affected = false } = {}) {
  const affectedContext = affected ? resolveAffectedContext() : null;
  const formatComparisonContext =
    affectedContext ?? resolveAffectedContext({ globalImpactMode: 'preserve' });
  const diffRange =
    affectedContext?.mode === 'affected'
      ? `${affectedContext.base}...${affectedContext.head}`
      : hasCommit('HEAD^')
        ? 'HEAD^..HEAD'
        : null;
  const patchSteps = diffRange
    ? [commandCheck('patch-whitespace', ['git', 'diff', '--check', diffRange, '--'])]
    : [
        executionStep('patch-whitespace', () => {
          console.warn(
            '[verification] Skipping patch whitespace check: no comparison base exists.',
          );
          return Object.freeze({ kind: 'passed', id: 'patch-whitespace' });
        }),
      ];
  const workflowSteps = createCicdQualityWorkflow().steps.map(step =>
    commandCheck(step.id, step.command),
  );
  const lintSteps = [
    executionStep('lint', runtime =>
      evaluateAndReport(
        'lint',
        runtime.runWorkspaceTasks(['lint'], {
          affected,
          continueOnError: true,
          exitOnFailure: false,
        }),
      ),
    ),
  ];
  const formatCandidatePaths = selectFormatCandidatePaths(formatComparisonContext);
  const formatSteps = formatCandidatePaths
    ? prettierChecks(formatCandidatePaths)
    : [commandCheck('format', ['npm', 'run', 'format:check'])];

  return Object.freeze([
    ...patchSteps,
    ...workflowSteps,
    ...lintSteps,
    ...formatSteps,
    executionStep('quality-policy', (_runtime, previous) => {
      const failedChecks = previous.filter(isCicdCheckResult).filter(isFailedCicdCheck);
      if (failedChecks.length > 0) {
        throw new Error(
          `failed quality checks: ${failedChecks.map(result => result.id).join(', ')}`,
        );
      }
      return Object.freeze({ kind: 'passed', id: 'quality-policy' });
    }),
  ]);
}

/**
 * Full verification broadens behavioral checks, but formatting remains a
 * changed-subject invariant whenever an exact comparison supplied that
 * subject. An unresolved comparison falls back to the repository-wide check.
 *
 * @param {import('./affected.mjs').AffectedResolution | null} comparisonContext
 * @returns {readonly string[] | null}
 */
export function selectFormatCandidatePaths(comparisonContext) {
  if (!comparisonContext) return null;
  return comparisonContext.changedFiles.length > 0 ? comparisonContext.changedFiles : null;
}

/**
 * @param {string} [repositoryRoot]
 * @returns {string[]}
 */
export function collectCicdUnitTestPaths(repositoryRoot = process.cwd()) {
  const absoluteRoot = resolve(repositoryRoot, CICD_ROOT);
  return collectFiles(absoluteRoot)
    .map(filePath => relative(repositoryRoot, filePath).split(sep).join('/'))
    .filter(isCicdUnitTestPath)
    .sort((left, right) => left.localeCompare(right));
}

/** @param {string} filePath */
export function isCicdUnitTestPath(filePath) {
  return filePath.startsWith(`${CICD_ROOT}/`) && filePath.endsWith('.test.mjs');
}

/**
 * @param {string} directory
 * @returns {string[]}
 */
function collectFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(entryPath);
    return entry.isFile() ? [entryPath] : [];
  });
}

/** @param {string} ref */
function hasCommit(ref) {
  return spawnSync('git', ['rev-parse', '--verify', ref], { stdio: 'ignore' }).status === 0;
}

/**
 * @param {string} id
 * @param {readonly [string, ...string[]] | readonly string[]} command
 * @returns {import('./execution-program.mjs').ExecutionStep<QualityExecutionRuntime>}
 */
function commandCheck(id, command) {
  return executionStep(id, runtime => {
    const [executable, ...args] = command;
    if (!executable) return evaluateAndReport(id, new Error('command executable is empty'));
    return evaluateAndReport(id, runtime.runCommand(executable, args, { exitOnFailure: false }));
  });
}

/**
 * @param {readonly string[]} paths
 * @returns {readonly import('./execution-program.mjs').ExecutionStep<QualityExecutionRuntime>[]}
 */
function prettierChecks(paths) {
  const existingFiles = paths.filter(filePath => existsSync(filePath));
  if (existingFiles.length === 0) {
    return [
      executionStep('format', () => {
        console.log('[verification] No changed files require Prettier validation.');
        return Object.freeze({ kind: 'passed', id: 'format' });
      }),
    ];
  }
  return chunks(existingFiles, 100).map((filePaths, index) =>
    commandCheck(`format-${index + 1}`, [
      'node',
      'config/formatting/run-prettier.mjs',
      '--check',
      '--ignore-unknown',
      ...filePaths,
    ]),
  );
}

/** @param {string} id @param {unknown} execution */
function evaluateAndReport(id, execution) {
  const result = evaluateCicdStepResult(
    id,
    execution instanceof Error
      ? { kind: 'failed-to-start', error: execution.message }
      : execution && typeof execution === 'object' && 'error' in execution && execution.error
        ? { kind: 'failed-to-start', error: errorMessage(execution.error) }
        : {
            kind: 'completed',
            exitCode:
              execution && typeof execution === 'object' && 'status' in execution
                ? Number(execution.status ?? 1)
                : 1,
          },
  );
  if (isFailedCicdCheck(result)) console.error(`[verification] ${result.id} ${result.reason}`);
  return result;
}

/** @param {unknown} value @returns {value is CicdCheckResult} */
function isCicdCheckResult(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    'kind' in value &&
    (value.kind === 'passed' || value.kind === 'failed') &&
    'id' in value &&
    typeof value.id === 'string',
  );
}

/** @template T @param {readonly T[]} values @param {number} size @returns {T[][]} */
function chunks(values, size) {
  return Array.from({ length: Math.ceil(values.length / size) }, (_, index) =>
    values.slice(index * size, (index + 1) * size),
  );
}

/** @param {string} id @param {string} reason @returns {FailedCicdCheck} */
function failedCheck(id, reason) {
  return Object.freeze({ kind: 'failed', id, reason });
}
