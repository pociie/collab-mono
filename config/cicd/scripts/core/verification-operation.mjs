// @ts-check
import { z } from 'zod';
import {
  cicdCommandSchema,
  cicdIdSchema,
  cicdRepositoryPathSchema,
  createCicdOperationSchema,
  loadCicdYamlContract,
} from '../../operation-manifest.mjs';
import {
  executionProgram,
  executionStep,
  runExecutionProgram,
} from '../../pipeline/execution-program.mjs';

/**
 * @typedef {Readonly<{
 *   affected?: boolean,
 *   globalImpactMode?: 'expand' | 'preserve',
 *   args?: readonly string[],
 * }>} VerificationRunOptions
 */
/** @typedef {Readonly<{ action: string, index: number }>} VerificationStepPosition */
/**
 * @typedef {Readonly<{
 *   runCommand: (command: string, args: readonly string[], options?: { exitOnFailure?: boolean }) => unknown,
 *   runWorkspaceTasks: (tasks: readonly string[], options?: { affected?: boolean, globalImpactMode?: 'expand' | 'preserve', packageNames?: readonly string[], continueOnError?: boolean, exitOnFailure?: boolean }) => unknown,
 *   selectWorkspacePackages: (scope: string) => readonly string[] | null,
 *   materializeProgram: (program: string, options: VerificationRunOptions) => readonly import('../../pipeline/execution-program.mjs').ExecutionStep<VerificationEnvironment>[],
 * }>} VerificationEnvironment
 */
/**
 * @typedef {(environment: VerificationEnvironment, options: VerificationRunOptions, position: VerificationStepPosition) => readonly import('../../pipeline/execution-program.mjs').ExecutionStep<VerificationEnvironment>[]} MaterializeVerificationStep
 */
/** @typedef {Readonly<{ kind: 'program', program: string, materialize: MaterializeVerificationStep }>} ProgramVerificationStep */
/** @typedef {Readonly<{ kind: 'process', command: readonly string[], forwardArguments: boolean, materialize: MaterializeVerificationStep }>} ProcessVerificationStep */
/** @typedef {Readonly<{ kind: 'workspace-tasks', tasks: readonly string[], scope: string, continueOnError: boolean, materialize: MaterializeVerificationStep }>} WorkspaceVerificationStep */
/** @typedef {ProgramVerificationStep | ProcessVerificationStep | WorkspaceVerificationStep} VerificationStep */

const programStepSchema = z
  .object({ program: cicdIdSchema })
  .strict()
  .transform(declaration => defineProgramStep(declaration.program));

const commandStepSchema = z
  .object({
    command: cicdCommandSchema,
    forwardArguments: z.boolean().default(false),
  })
  .strict()
  .transform(declaration => defineProcessStep(declaration.command, declaration.forwardArguments));

const workspaceTaskStepSchema = z
  .object({
    workspaceTasks: z.array(cicdIdSchema).min(1),
    scope: cicdIdSchema,
    continueOnError: z.boolean().default(false),
  })
  .strict()
  .transform(declaration =>
    defineWorkspaceStep(declaration.workspaceTasks, declaration.scope, declaration.continueOnError),
  );

/** @type {z.ZodType<VerificationStep>} */
const verificationStepSchema = z.union([
  programStepSchema,
  commandStepSchema,
  workspaceTaskStepSchema,
]);
const verificationActionSchema = z
  .object({ steps: z.array(verificationStepSchema).min(1) })
  .strict();

export const verificationOperationSchema = createCicdOperationSchema({
  schemaVersion: 'collab-verification-operation/v1',
  id: 'verification',
  resources: z.object({ typecheckProject: cicdRepositoryPathSchema }).strict(),
  action: verificationActionSchema,
});

export const verificationOperation = loadCicdYamlContract(
  new URL('./verification.operation.yml', import.meta.url),
  verificationOperationSchema,
  'verification operation',
);

/**
 * Produce the stable CLI command for any action declared by the operation.
 *
 * @param {string} action
 * @param {readonly string[]} [args]
 * @returns {readonly [string, ...string[]]}
 */
export function verificationCommand(action, args = []) {
  verificationAction(action);
  return /** @type {readonly [string, ...string[]]} */ (
    Object.freeze([...verificationOperation.entry.command, action, ...args])
  );
}

/** @param {string} action */
export function verificationAction(action) {
  const declaration = verificationOperation.actions[action];
  if (!declaration) throw new Error(`Unknown verification action: ${action}`);
  return declaration;
}

/** @param {unknown} value */
export function parseVerificationActionId(value) {
  const action = cicdIdSchema.parse(value);
  verificationAction(action);
  return action;
}

/**
 * Inject one cohesive execution environment. Every declaration becomes a
 * uniform immutable program before the generic left-fold runner sees it.
 *
 * @param {VerificationEnvironment} environment
 */
export function createVerificationRunner(environment) {
  /** @param {string} action @param {VerificationRunOptions} [options] */
  return function run(action, options = {}) {
    const context = Object.freeze({ ...options });
    const steps = verificationAction(action).steps.flatMap((step, index) =>
      step.materialize(environment, context, Object.freeze({ action, index })),
    );
    return runExecutionProgram(executionProgram(`verification-${action}`, steps), environment);
  };
}

/** @param {string} program @returns {ProgramVerificationStep} */
function defineProgramStep(program) {
  return Object.freeze({
    kind: 'program',
    program,
    materialize: (environment, options) => environment.materializeProgram(program, options),
  });
}

/**
 * @param {readonly string[]} command
 * @param {boolean} forwardArguments
 * @returns {ProcessVerificationStep}
 */
function defineProcessStep(command, forwardArguments) {
  const declaredCommand = Object.freeze([...command]);
  return Object.freeze({
    kind: 'process',
    command: declaredCommand,
    forwardArguments,
    materialize: (environment, options, position) => [
      executionStep(`${position.action}-${position.index + 1}`, () => {
        const [executable, ...declaredArguments] = declaredCommand;
        if (!executable) throw new Error('verification command has no executable');
        const forwardedArguments = forwardArguments ? (options.args ?? []) : [];
        return environment.runCommand(executable, [...declaredArguments, ...forwardedArguments]);
      }),
    ],
  });
}

/**
 * @param {readonly string[]} tasks
 * @param {string} scope
 * @param {boolean} continueOnError
 * @returns {WorkspaceVerificationStep}
 */
function defineWorkspaceStep(tasks, scope, continueOnError) {
  const declaredTasks = Object.freeze([...tasks]);
  return Object.freeze({
    kind: 'workspace-tasks',
    tasks: declaredTasks,
    scope,
    continueOnError,
    materialize: (environment, options, position) => [
      executionStep(`${position.action}-${position.index + 1}`, () => {
        const packageNames = environment.selectWorkspacePackages(scope);
        return environment.runWorkspaceTasks(declaredTasks, {
          affected: options.affected ?? false,
          globalImpactMode: options.globalImpactMode ?? 'expand',
          ...(packageNames ? { packageNames } : {}),
          continueOnError,
        });
      }),
    ],
  });
}
