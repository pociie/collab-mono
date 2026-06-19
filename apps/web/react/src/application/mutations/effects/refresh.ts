/**
 * refresh effect — SSD-26
 *
 * Fetches a fresh snapshot via resource.load(), writes it to React Query cache,
 * and if the revision changed, calls resource.apply() to reconcile Zustand.
 */

import type { MutationEffect } from '../application-mutation.js';
import type { RefreshableResource } from '../../resources/refreshable-resource.js';

export function refresh<Input, Output, Scope, Snapshot>(
  resource: RefreshableResource<Scope, Snapshot>,
  scopeOf: (context: { input: Input; output: Output }) => Scope,
): MutationEffect<Input, Output> {
  return {
    async run({ input, output, runtime }) {
      const scope = scopeOf({ input, output });
      const key = resource.queryKey(scope);
      const snapshot = await resource.load(scope);

      const previous = runtime.queryClient.getQueryData(key) as Snapshot | undefined;
      const previousRevision = previous ? resource.revisionOf(previous) : undefined;
      const nextRevision = resource.revisionOf(snapshot);

      runtime.queryClient.setQueryData(key, snapshot);

      if (nextRevision !== previousRevision) {
        resource.apply(snapshot, scope);
      }
    },
  };
}
