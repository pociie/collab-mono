// @ts-check
import { spawnSync } from 'node:child_process';

/**
 * @typedef {object} RunCommandOptions
 * @property {string} [cwd]
 * @property {NodeJS.ProcessEnv} [env]
 * @property {boolean} [exitOnFailure]
 */

/**
 * Run a command without a shell so command arguments remain data rather than executable text.
 *
 * @param {string} command
 * @param {readonly string[]} args
 * @param {RunCommandOptions} [options]
 */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? process.cwd(),
    env: options.env ?? process.env,
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    if (options.exitOnFailure === false) return result;
    throw result.error;
  }

  if (result.status !== 0) {
    if (options.exitOnFailure === false) return result;
    process.exit(result.status ?? 1);
  }

  return result;
}
