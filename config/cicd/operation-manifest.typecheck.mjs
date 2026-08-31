// @ts-check
import {
  verificationAction,
  verificationCommand,
  verificationOperation,
} from './scripts/core/verification-operation.mjs';

export const testCommand = verificationCommand('test');
export const coverageAction = verificationAction('coverage');
export const typecheckProject = verificationOperation.resources.typecheckProject;

// Action names are declarative and therefore checked against the loaded
// operation at runtime instead of being duplicated as a TypeScript enum.
export const declarativeActionLookup = verificationCommand('typecheck');

// @ts-expect-error concern resources remain a closed contract
verificationOperation.resources.runCoverage;
