import type { WorkspaceExternalEffect } from '../../../domain/work-history/index.js';

export interface RecoveryPlanningSessionStateSnapshot {
  readonly sessionRef: string;
  readonly sessionRevision: number;
  readonly recoveryEpoch: number;
  readonly canonicalEventOffset: number;
  readonly projectionCanonicalEventOffset: number;
  readonly projectionRevision: number;
  readonly projectionCursorRef: string;
  readonly projectionState: 'fresh' | 'stale' | 'rebuild_required' | 'failed';
  readonly stateDigest: string;
  readonly workspaceIdentityRef: string;
  readonly inspectedAt: string;
  readonly planExpiresAt: string;
  readonly claimSetDigest: string;
  readonly externalEffectSetDigest: string;
  readonly authorityDecision: {
    readonly decisionRef: string;
    readonly scopeRef: string;
    readonly outcome: 'approved' | 'denied';
    readonly expiresAt?: string;
  };
  readonly externalEffects: readonly WorkspaceExternalEffect[];
}

export interface RecoveryPlanningSessionStateReader {
  inspectSessionState(sessionRef: string): Promise<RecoveryPlanningSessionStateSnapshot>;
}
