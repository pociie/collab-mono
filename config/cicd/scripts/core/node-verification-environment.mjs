// @ts-check
import { createCicdQualityExecutionSteps } from '../../pipeline/quality-suite.mjs';
import {
  standaloneTestPackageNames,
  workspaceTestSelection,
} from '../../pipeline/test-selection.mjs';
import { run as runCommand } from './run-command.mjs';
import { runTurboTasks } from './run-turbo-task.mjs';

/**
 * Compose Node, Turborepo, repository selection, and reusable programs behind
 * the stable verification environment expected by the functional runner.
 * Tool-specific decisions remain at this composition boundary.
 *
 * @returns {import('./verification-operation.mjs').VerificationEnvironment}
 */
export function createNodeVerificationEnvironment() {
  return Object.freeze({
    runCommand,
    runWorkspaceTasks: runTurboTasks,
    selectWorkspacePackages,
    materializeProgram,
  });
}

/** @param {string} scope */
function selectWorkspacePackages(scope) {
  if (scope === 'all') return null;
  if (scope === 'test-packages') return standaloneTestPackageNames();
  if (scope === 'coverage-packages') return workspaceTestSelection().coveragePackageNames;
  throw new Error(`Unknown verification workspace scope: ${scope}`);
}

/**
 * @param {string} program
 * @param {import('./verification-operation.mjs').VerificationRunOptions} options
 */
function materializeProgram(program, options) {
  if (program === 'repository-quality') return createCicdQualityExecutionSteps(options);
  throw new Error(`Unknown verification program: ${program}`);
}
