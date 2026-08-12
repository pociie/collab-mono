import type {
  ExternalChangeRecoveryGraphSnapshot,
  ExternalChangeRecoveryReceiptRef,
} from '../../../domain/work-history/external-change-recovery-graph.js';
import type { RuntimeLedgerProjectionSnapshot } from './runtime-ledger-session-port.js';

export interface AppendExternalChangeRecoveryGraphCommand {
  readonly operationId: string;
  readonly requestDigest: string;
  readonly expectedSessionRevision: number;
  readonly principalRef: string;
  readonly graph: ExternalChangeRecoveryGraphSnapshot;
}

export type ExternalChangeRecoveryGraphWriteOutcome =
  | 'committed'
  | 'idempotent_replay'
  | 'revision_conflict'
  | 'operation_conflict'
  | 'rejected'
  | 'failed'
  | 'outcome_unknown';

export interface ExternalChangeRecoveryGraphWriteReceipt {
  readonly outcome: ExternalChangeRecoveryGraphWriteOutcome;
  readonly durable: boolean;
  readonly operationId: string;
  readonly requestDigest: string;
  readonly graphId?: string;
  readonly sessionRevision?: number;
  readonly failureCode?: string;
}

export type ExternalChangeRecoveryGraphReadResult =
  | { readonly status: 'found'; readonly graph: ExternalChangeRecoveryGraphSnapshot }
  | { readonly status: 'not_found' }
  | { readonly status: 'corrupt'; readonly failureCode: string };

export interface ExternalChangeRecoveryRollbackSelection {
  readonly mode: 'v4_aware_activation_off';
  readonly writersActive: false;
  readonly compatibilityProjectionRef: string;
  readonly receipt: ExternalChangeRecoveryReceiptRef;
}

/**
 * Dormant Phase-2 persistence boundary. Production activation, Task rebinding, and source
 * recovery remain separate later-phase capabilities.
 */
export interface ExternalChangeRecoveryGraphPort {
  appendRecoveryGraph(
    command: AppendExternalChangeRecoveryGraphCommand,
  ): Promise<ExternalChangeRecoveryGraphWriteReceipt>;
  readRecoveryGraph(graphId: string): Promise<ExternalChangeRecoveryGraphReadResult>;
  readSchema4CompatibilityProjection(
    sessionId: string,
  ): Promise<RuntimeLedgerProjectionSnapshot | null>;
  readRollbackSelection(graphId: string): Promise<ExternalChangeRecoveryRollbackSelection | null>;
}
