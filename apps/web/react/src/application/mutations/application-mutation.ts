/**
 * Typed Mutation Workflow — SSD-25
 *
 * Each mutation declares its own Input, Output, effect pipeline, and optimistic
 * rollback contract. No central event union or executor modification is needed
 * when adding a new workflow.
 */

import type { MutationRuntime } from './mutation-runtime.js';

// ── Effect interfaces ─────────────────────────────────────────────────────────

export interface MutationEffect<Input, Output> {
  run(context: {
    input: Input;
    output: Output;
    runtime: MutationRuntime;
  }): Promise<void>;
}

export interface OptimisticMutation<Input, Checkpoint> {
  apply(input: Input, runtime: MutationRuntime): Checkpoint;
  rollback(checkpoint: Checkpoint, runtime: MutationRuntime): void;
}

export interface MutationFailureEffect<Input> {
  run(context: {
    input: Input;
    error: unknown;
    runtime: MutationRuntime;
  }): Promise<void>;
}

// ── Core contract ─────────────────────────────────────────────────────────────

export interface ApplicationMutation<Input, Output, Checkpoint = never> {
  execute(input: Input): Promise<Output>;
  optimistic?: OptimisticMutation<Input, Checkpoint>;
  /** Effects run sequentially after the command succeeds. */
  afterCommit?: readonly MutationEffect<Input, Output>[];
  /** Effects run after the command fails and any rollback completes. */
  onError?: readonly MutationFailureEffect<Input>[];
}

/**
 * Identity factory. TypeScript infers exact Input/Output types for each
 * workflow without a central registry or executor modification.
 */
export function defineMutation<Input, Output, Checkpoint = never>(
  mutation: ApplicationMutation<Input, Output, Checkpoint>,
): ApplicationMutation<Input, Output, Checkpoint> {
  return mutation;
}
