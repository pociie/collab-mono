import { createSqliteModelCostSessionStore } from '../adapters/outbound/session-store/sqlite-model-cost-session-store.js';
import { createSqliteSessionStore } from '../adapters/outbound/session-store/sqlite-session-store.js';
import type { ModelCostSessionStore } from '../application/ports/outbound/model-cost-session-store.js';

export interface RuntimeSessionAdapters {
  readonly createLocalSessionRecallStore: typeof createSqliteSessionStore;
}

export function runtimeSessionAdapters(): RuntimeSessionAdapters {
  return {
    createLocalSessionRecallStore: createSqliteSessionStore,
  };
}

export type RuntimeModelCostSessionPersistenceInput =
  | { readonly enabled?: false }
  | {
      readonly enabled: true;
      readonly dbPath: string;
      readonly busyTimeoutMs?: number;
    };

/**
 * Package-private and default-off. It is intentionally absent from the
 * composition barrel so existing callers and the legacy recall fallback are
 * unchanged until a later activation phase opts in.
 */
export function createRuntimeModelCostSessionPersistence(
  input: RuntimeModelCostSessionPersistenceInput = {},
): ModelCostSessionStore | undefined {
  if (input.enabled !== true) return undefined;
  return createSqliteModelCostSessionStore({
    dbPath: input.dbPath,
    ...(input.busyTimeoutMs === undefined ? {} : { busyTimeoutMs: input.busyTimeoutMs }),
  });
}
