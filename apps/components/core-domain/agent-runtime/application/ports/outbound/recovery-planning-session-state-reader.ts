import type { WorkspaceExternalEffect } from '../../../domain/work-history/index.js';

export interface RecoveryPlanningSessionStateSnapshot {
  readonly sessionRef: string;
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly projectionCanonicalEventOffset: number;
  readonly projectionRevision: number;
  readonly projectionState: 'fresh' | 'stale' | 'rebuild_required' | 'failed';
  readonly stateDigest: string;
  readonly externalEffects: readonly WorkspaceExternalEffect[];
}

export interface RecoveryPlanningSessionStateReader {
  inspectSessionState(sessionRef: string): Promise<RecoveryPlanningSessionStateSnapshot>;
}
