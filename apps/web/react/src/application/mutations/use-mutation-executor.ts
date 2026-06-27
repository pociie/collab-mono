/**
 * useMutationExecutor — Phase 6 item 9
 *
 * React hook that returns a stable MutationExecutor backed by the nearest
 * QueryClient and module-level service client singletons.
 *
 * Service clients use baseUrl:'' so all fetch calls resolve to relative paths
 * (/team/..., /workspace/...) — same as the direct fetch() calls in the
 * workflow execute() functions.
 */

import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createTeamServiceClient } from '@collab/team-contracts';
import { createWorkspaceServiceClient } from '@collab/workspace-contracts';
import { createWebMutationRuntime } from './mutation-runtime.js';
import { createMutationExecutor, type MutationExecutor } from './mutation-executor.js';

const teamClient = createTeamServiceClient({ baseUrl: '' });
const workspaceClient = createWorkspaceServiceClient({ baseUrl: '' });

export function useMutationExecutor(): MutationExecutor {
  const queryClient = useQueryClient();
  return useMemo(
    () =>
      createMutationExecutor(
        createWebMutationRuntime({ queryClient, teamClient, workspaceClient }),
      ),
    [queryClient],
  );
}
