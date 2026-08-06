/**
 * optimistic helper — SSD-26
 *
 * Creates an OptimisticMutation that applies a temporary Zustand patch before
 * the command fires and rolls it back if the command fails.
 *
 * Phase 6 will replace the `any` store types with the concrete
 * `useProjectWorkspaceStore` shape.
 */

import type { OptimisticMutation } from '../application-mutation.js';
import type { MutationRuntime } from '../mutation-runtime.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoreUpdate = (draft: any) => void;

export interface OptimisticPatch<Input> {
  /** Derive the Zustand update from mutation input. */
  update(input: Input): StoreUpdate;
  /** Restore the store from the recorded checkpoint. */
  restore(checkpoint: StoreUpdate, runtime: MutationRuntime): void;
}

export function optimistic<Input>(
  patch: OptimisticPatch<Input>,
): OptimisticMutation<Input, StoreUpdate> {
  return {
    apply(input, _runtime) {
      const update = patch.update(input);
      // Phase 6: runtime.dispatch(update) or Zustand immer apply
      return update;
    },
    rollback(checkpoint, runtime) {
      patch.restore(checkpoint, runtime);
    },
  };
}
