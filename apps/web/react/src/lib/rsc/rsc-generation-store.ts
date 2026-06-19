/**
 * RSC generation counter store — Phase 6 item 4 (SSD-26)
 *
 * Tracks a per-endpoint integer generation. When a mutation invalidates
 * an RSC endpoint via MutationRuntime.invalidateRscGeneration(), the counter
 * increments and RemoteSlot components subscribed to that endpoint re-fetch.
 *
 * This replaces the clearSlotCache() pattern with a scope-based approach:
 * instead of invalidating by prefix string, callers provide the exact endpoint
 * that a resource's rscEndpoints() returned.
 */

import { create } from 'zustand';

interface RscGenerationState {
  /** Per-endpoint generation counter. Starts at 0 (not stored; absence = 0). */
  generations: Readonly<Record<string, number>>;
  /**
   * Global storage generation counter. Incremented when the active storage
   * adapter changes. RemoteSlot includes this in its query key so that all
   * slots re-fetch simultaneously on adapter switch, regardless of endpoint.
   */
  storageGeneration: number;
  /** Increment the generation for a single endpoint. */
  invalidate(endpoint: string): void;
  /** Increment the storage generation — invalidates every active RemoteSlot. */
  invalidateStorage(): void;
  /** Read the current generation for an endpoint (0 if never invalidated). */
  generationFor(endpoint: string): number;
}

export const useRscGenerationStore = create<RscGenerationState>()((set, get) => ({
  generations: {},
  storageGeneration: 0,

  invalidate(endpoint) {
    set(s => ({
      generations: {
        ...s.generations,
        [endpoint]: (s.generations[endpoint] ?? 0) + 1,
      },
    }));
  },

  invalidateStorage() {
    set(s => ({ storageGeneration: s.storageGeneration + 1 }));
  },

  generationFor(endpoint) {
    return get().generations[endpoint] ?? 0;
  },
}));

/**
 * Standalone function for use in MutationRuntime.invalidateRscGeneration().
 * Keeps the runtime construction free of React hooks.
 */
export function invalidateRscGeneration(endpoint: string): void {
  useRscGenerationStore.getState().invalidate(endpoint);
}

/**
 * Standalone function for use in MutationRuntime.invalidateRscStorage().
 * Increments storageGeneration → every RemoteSlot re-fetches its RSC payload.
 */
export function invalidateRscStorage(): void {
  useRscGenerationStore.getState().invalidateStorage();
}
