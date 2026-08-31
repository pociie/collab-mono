// @ts-check

/**
 * A small functional core for CI/CD programs. Declarative adapters materialize
 * immutable steps, while this module only knows how to fold those steps.
 *
 * @template Context
 * @typedef {Readonly<{
 *   id: string,
 *   execute: (context: Context, previous: readonly unknown[]) => unknown,
 * }>} ExecutionStep
 */

/**
 * @template Context
 * @typedef {Readonly<{
 *   id: string,
 *   steps: readonly ExecutionStep<Context>[],
 * }>} ExecutionProgram
 */

/**
 * @template Context
 * @param {string} id
 * @param {(context: Context, previous: readonly unknown[]) => unknown} execute
 * @returns {ExecutionStep<Context>}
 */
export function executionStep(id, execute) {
  return Object.freeze({ id, execute });
}

/**
 * @template Context
 * @param {string} id
 * @param {readonly ExecutionStep<Context>[]} steps
 * @returns {ExecutionProgram<Context>}
 */
export function executionProgram(id, steps) {
  const stepIds = steps.map(step => step.id);
  if (new Set(stepIds).size !== stepIds.length) {
    throw new Error(`Execution program ${id} contains duplicate step IDs`);
  }
  return Object.freeze({ id, steps: Object.freeze([...steps]) });
}

/**
 * Execute a program as a left fold. Steps receive an immutable result history,
 * which supports aggregate policies without adding special cases to the runner.
 *
 * @template Context
 * @param {ExecutionProgram<Context>} program
 * @param {Context} context
 * @returns {readonly unknown[]}
 */
export function runExecutionProgram(program, context) {
  return program.steps.reduce(
    (results, step) => Object.freeze([...results, step.execute(context, results)]),
    /** @type {readonly unknown[]} */ (Object.freeze([])),
  );
}
