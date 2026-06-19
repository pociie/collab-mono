/**
 * MutationExecutor — Phase 6 skeleton.
 *
 * Runs an ApplicationMutation through its full lifecycle:
 *   optimistic apply → execute → afterCommit effects → Zustand reconcile
 *   (or rollback + onError effects on failure)
 *
 * The executor does not interpret the mutation type. It follows the declared
 * structure — allowing new workflows to be added without modifying this file.
 */

import type { ApplicationMutation } from './application-mutation.js';
import type { MutationRuntime } from './mutation-runtime.js';

export interface MutationExecutor {
  run<Input, Output, Checkpoint>(
    mutation: ApplicationMutation<Input, Output, Checkpoint>,
    input: Input,
  ): Promise<Output>;
}

export function createMutationExecutor(runtime: MutationRuntime): MutationExecutor {
  return {
    async run(mutation, input) {
      let checkpoint: unknown = undefined;

      // 1. Optimistic apply
      if (mutation.optimistic) {
        checkpoint = mutation.optimistic.apply(input, runtime);
      }

      let output: Awaited<ReturnType<typeof mutation.execute>>;
      try {
        // 2. Execute command
        output = await mutation.execute(input);
      } catch (error) {
        // Rollback optimistic state
        if (mutation.optimistic && checkpoint !== undefined) {
          mutation.optimistic.rollback(
            checkpoint as Parameters<typeof mutation.optimistic.rollback>[0],
            runtime,
          );
        }
        // Run onError effects
        for (const effect of mutation.onError ?? []) {
          await effect.run({ input, error, runtime }).catch(() => {
            /* individual effect errors are non-fatal */
          });
        }
        throw error;
      }

      // 3. afterCommit effects (sequential, non-fatal per effect)
      for (const effect of mutation.afterCommit ?? []) {
        await effect.run({ input, output, runtime }).catch(() => {
          /* effect failure does not roll back the committed command */
        });
      }

      return output;
    },
  };
}
