import {
  createSqliteSessionStore,
} from '../adapters/outbound/session-store/sqlite-session-store.js';

export interface RuntimeSessionAdapters {
  readonly createLocalSessionRecallStore: typeof createSqliteSessionStore;
}

export function runtimeSessionAdapters(): RuntimeSessionAdapters {
  return {
    createLocalSessionRecallStore: createSqliteSessionStore,
  };
}
