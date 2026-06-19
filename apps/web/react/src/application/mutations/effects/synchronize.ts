/**
 * synchronize effect — SSD-26
 *
 * Triggers a server-side sync use case (Team or Workspace) via the appropriate
 * service client. Used when a mutation changes settings that affect the server's
 * canonical snapshot (e.g. storage credentials, team/project selection).
 */

import type { MutationEffect } from '../application-mutation.js';

export type SynchronizationTarget = 'team' | 'workspace';

export interface SynchronizationScope {
  teamId?: string;
  projectId?: string;
  workAreaIds?: string[];
}

export function synchronize<Input, Output>(
  target: SynchronizationTarget,
  scopeOf: (context: { input: Input; output: Output }) => SynchronizationScope,
): MutationEffect<Input, Output> {
  return {
    async run({ input, output, runtime }) {
      const scope = scopeOf({ input, output });
      if (target === 'team') {
        await runtime.teamClient.sync(scope);
      } else {
        await runtime.workspaceClient.sync(scope);
      }
    },
  };
}
