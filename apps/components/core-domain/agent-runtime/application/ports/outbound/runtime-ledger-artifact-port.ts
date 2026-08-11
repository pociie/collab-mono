export interface RuntimeLedgerSafePayloadAttestation {
  readonly valueSafe: true;
  readonly containsSecret: false;
  readonly containsPrivateReasoning: false;
  readonly containsRawToolOutput: false;
}

export interface StoreRuntimeLedgerArtifactCommand {
  readonly bytes: Uint8Array;
  readonly mediaType: string;
  readonly classification: 'public' | 'internal';
  readonly safety: RuntimeLedgerSafePayloadAttestation;
  readonly createdAt: string;
}

export interface RuntimeLedgerArtifactReceipt {
  readonly outcome: 'stored' | 'idempotent_replay' | 'rejected' | 'failed';
  readonly artifactRef?: string;
  readonly contentDigest?: string;
  readonly byteLength?: number;
  readonly failureCode?: string;
}

export interface RuntimeLedgerArtifactPort {
  store(command: StoreRuntimeLedgerArtifactCommand): Promise<RuntimeLedgerArtifactReceipt>;
  readVerified(artifactRef: string): Promise<Uint8Array | null>;
}
