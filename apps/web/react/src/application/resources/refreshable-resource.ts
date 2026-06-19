/**
 * Refreshable Resource Object — SSD-26
 *
 * Encapsulates the three-layer data flow for a single remote resource:
 *   RSC endpoint → React Query cache → Zustand client projection
 *
 * Scope parameterizes the query key and fetch (e.g. { teamId, projectId }).
 * Snapshot is the normalized DTO stored in the cache and applied to Zustand.
 */

export interface RefreshableResource<Scope, Snapshot> {
  /** Stable React Query key for this scope. */
  queryKey(scope: Scope): readonly unknown[];
  /** Fetch the latest snapshot from the service. */
  load(scope: Scope): Promise<Snapshot>;
  /** Apply a validated snapshot to the Zustand store. */
  apply(snapshot: Snapshot, scope: Scope): void;
  /** RSC endpoints that should be revalidated when this resource changes. */
  rscEndpoints?(scope: Scope): readonly string[];
  /** Extract a revision string for change-detection. Returns undefined if not versioned. */
  revisionOf(snapshot: Snapshot): string | undefined;
}

/**
 * Identity factory. TypeScript infers exact Scope/Snapshot types for each
 * resource without a central registry.
 */
export function defineResource<Scope, Snapshot>(
  resource: RefreshableResource<Scope, Snapshot>,
): RefreshableResource<Scope, Snapshot> {
  return resource;
}
