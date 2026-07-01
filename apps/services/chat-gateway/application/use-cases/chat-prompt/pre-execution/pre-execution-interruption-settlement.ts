import {
  resolvePreExecutionInterruption,
  type PreExecutionInterruptionResolutionDependencies,
  type ResolvePreExecutionInterruptionInput,
} from './pre-execution-interruption-resolution.js';

export interface SettlePreExecutionInterruptionInput
  extends ResolvePreExecutionInterruptionInput, PreExecutionInterruptionResolutionDependencies {}

export function settlePreExecutionInterruption(
  input: SettlePreExecutionInterruptionInput,
): void {
  resolvePreExecutionInterruption(input);
}
