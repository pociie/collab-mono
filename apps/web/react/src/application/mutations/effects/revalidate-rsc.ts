/**
 * revalidateRsc effect — SSD-26
 *
 * Increments the RSC generation for each endpoint returned by
 * resource.rscEndpoints(). RemoteSlot components subscribe to the generation
 * and re-fetch their payload when it changes — without full-page remount.
 */

import type { MutationEffect } from '../application-mutation.js';
import type { RefreshableResource } from '../../resources/refreshable-resource.js';

export function revalidateRsc<Input, Output, Scope, Snapshot>(
  resource: RefreshableResource<Scope, Snapshot>,
  scopeOf: (context: { input: Input; output: Output }) => Scope,
): MutationEffect<Input, Output> {
  return {
    async run({ input, output, runtime }) {
      if (!resource.rscEndpoints) return;
      const scope = scopeOf({ input, output });
      for (const endpoint of resource.rscEndpoints(scope)) {
        runtime.invalidateRscGeneration(endpoint);
      }
    },
  };
}
