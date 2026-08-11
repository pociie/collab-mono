export type RuntimeSessionProjectionState =
  | 'fresh'
  | 'stale'
  | 'rebuild_required'
  | 'rebuild_failed'
  | 'orphan_review_required';

export interface RuntimeSessionProjectionCursor {
  readonly sessionId: string;
  readonly projectionName: string;
  readonly state: RuntimeSessionProjectionState;
  readonly sessionRevision: number;
  readonly eventOffset: number;
  readonly generationId?: string;
  readonly manifestDigest?: string;
  readonly generationDigest?: string;
  readonly pointerDigest?: string;
  readonly lastError?: string;
}

export interface RuntimeSessionProjectionRebuildReceipt {
  readonly state: RuntimeSessionProjectionState;
  readonly sessionId: string;
  readonly generationId?: string;
  readonly manifestDigest?: string;
  readonly sessionRevision: number;
  readonly eventOffset: number;
  readonly orphanPaths: readonly string[];
  readonly reason?: string;
}

export interface RuntimeSessionProjectionPort {
  inspectCursor(sessionId: string): Promise<RuntimeSessionProjectionCursor>;
  rebuild(sessionId: string): Promise<RuntimeSessionProjectionRebuildReceipt>;
  reportOrphans(sessionId: string): Promise<readonly string[]>;
}
