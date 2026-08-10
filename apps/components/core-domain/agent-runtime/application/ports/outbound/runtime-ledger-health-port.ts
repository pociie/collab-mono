export type RuntimeLedgerReadiness =
  | 'ready'
  | 'migration_required'
  | 'rebuild_required'
  | 'busy'
  | 'degraded'
  | 'failed';

export interface RuntimeLedgerHealthSnapshot {
  readonly schemaInspection: string;
  readonly supportedSchemaVersion?: 4;
  readonly canonicalWriteReadiness: RuntimeLedgerReadiness;
  readonly writersActive: false;
  readonly migrationState: 'not_required' | 'required' | 'running' | 'failed';
  readonly projectionState: 'fresh' | 'stale' | 'rebuild_required' | 'failed';
  readonly reason?: string;
}

export interface RuntimeLedgerHealthPort {
  inspectHealth(): Promise<RuntimeLedgerHealthSnapshot>;
}
