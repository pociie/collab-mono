import type { HandoffReloadRequest } from '../runtime/runtime-read-model.js';

export const HANDOFF_RELOAD_REQUEST_STORE = Symbol('HANDOFF_RELOAD_REQUEST_STORE');

export interface HandoffReloadRequestStore {
  pendingRequests(input: {
    readonly workspacePath?: string;
    readonly sessionId?: string;
  }): Promise<readonly HandoffReloadRequest[]>;

  markLoaded(input: {
    readonly workspacePath?: string;
    readonly requestIds: readonly string[];
    readonly loadedByRunId: string;
    readonly resultingHandoffPackageId?: string;
  }): Promise<void>;
}
