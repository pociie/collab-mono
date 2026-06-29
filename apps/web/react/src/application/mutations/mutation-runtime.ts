/**
 * MutationRuntime — injected into every MutationEffect and OptimisticMutation.
 *
 * Provides access to QueryClient, RSC resource cache, Zustand store dispatch,
 * and typed service clients. Components, global window events, and hidden
 * singletons are not valid dependency sources.
 */

import type { QueryClient } from '@tanstack/react-query';
import type { TeamServiceClient } from '@collab/team-contracts';
import type { WorkspaceServiceClient } from '@collab/workspace-contracts';
import { invalidateRscGeneration, invalidateRscStorage } from '@/lib/rsc/rsc-generation-store.js';
import {
  useMutationStatusStore,
  type MutationFailurePhase,
  type MutationFailureRecord,
} from './mutation-status-store.js';

export interface MutationRuntime {
  /** @tanstack/react-query QueryClient for cache reads and invalidations. */
  queryClient: QueryClient;
  /** Increment the RSC generation for a given endpoint path. */
  invalidateRscGeneration(endpoint: string): void;
  /** Increment the global storage generation — re-fetches every active RemoteSlot. */
  invalidateRscStorage(): void;
  /** Team service HTTP client. */
  teamClient: TeamServiceClient;
  /** Workspace service HTTP client. */
  workspaceClient: WorkspaceServiceClient;
  /** Record command/effect failures for shared UI and diagnostics. */
  recordMutationFailure(phase: MutationFailurePhase, error: unknown): MutationFailureRecord;
}

/**
 * Build a MutationRuntime for the web application layer.
 * Pass the QueryClient from the nearest QueryClientProvider.
 */
export function createWebMutationRuntime(options: {
  queryClient: QueryClient;
  teamClient: TeamServiceClient;
  workspaceClient: WorkspaceServiceClient;
}): MutationRuntime {
  return {
    queryClient: options.queryClient,
    invalidateRscGeneration,
    invalidateRscStorage,
    teamClient: options.teamClient,
    workspaceClient: options.workspaceClient,
    recordMutationFailure: (phase, error) =>
      useMutationStatusStore.getState().recordFailure(phase, error),
  };
}
