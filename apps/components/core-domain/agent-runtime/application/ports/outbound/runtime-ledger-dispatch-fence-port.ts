export interface RuntimeLedgerDispatchFenceRequest {
  readonly operationId: string;
  readonly requestDigest: string;
  readonly sessionId: string;
  readonly expectedSessionRevision: number;
  readonly expectedRecoveryEpoch: number;
  readonly planId: string;
  readonly planRequestDigest: string;
  readonly principalRef: string;
  readonly authorityDecisionRef: string;
  readonly authorityScopeRef: string;
  readonly expiresAt: string;
}

export interface RuntimeLedgerDispatchFence {
  readonly fenceToken: string;
  readonly sessionId: string;
  readonly fencedSessionRevision: number;
  readonly fencedRecoveryEpoch: number;
  readonly planId: string;
  readonly acquiredReceiptRef: string;
  readonly acquiredAt: string;
  readonly expiresAt: string;
}

export type RuntimeLedgerDispatchFenceResult =
  | {
      readonly outcome: 'acquired' | 'idempotent_replay';
      readonly fence: RuntimeLedgerDispatchFence;
    }
  | {
      readonly outcome:
        | 'operation_conflict'
        | 'revision_conflict'
        | 'authority_denied'
        | 'expired'
        | 'busy'
        | 'failed'
        | 'outcome_unknown';
      readonly failureCode: string;
    };

/**
 * Recovery mutators must require the opaque token and exact fenced revision/epoch. A fence never
 * grants authority; it only prevents new dispatch after authority and freshness have been proven.
 */
export interface RuntimeLedgerDispatchFencePort {
  acquireFence(
    request: RuntimeLedgerDispatchFenceRequest,
  ): Promise<RuntimeLedgerDispatchFenceResult>;
  inspectFence(operationId: string): Promise<RuntimeLedgerDispatchFenceResult | null>;
  releaseUnusedFence(input: {
    readonly operationId: string;
    readonly requestDigest: string;
    readonly fenceToken: string;
    readonly expectedSessionRevision: number;
    readonly expectedRecoveryEpoch: number;
  }): Promise<
    | { readonly outcome: 'released' | 'idempotent_replay'; readonly receiptRef: string }
    | { readonly outcome: 'conflict' | 'busy' | 'failed'; readonly failureCode: string }
  >;
}
