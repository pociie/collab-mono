import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import type { RuntimeLedgerHealthPort } from '../../../application/ports/outbound/runtime-ledger-health-port.js';
import type {
  AcceptedPreDispatchCheckpointFactSet,
  AppendWorkCheckpointCommand,
  AppendWorkHistoryEventCommand,
  CommitAcceptedPreDispatchCheckpointCommand,
  CreateOrResumeRuntimeLedgerSessionCommand,
  RuntimeLedgerInitializationResult,
  RuntimeLedgerMutationIdentity,
  RuntimeLedgerOperationReceipt,
  RuntimeLedgerProjectionSnapshot,
  RuntimeLedgerSchemaInspection,
  RuntimeSessionLedgerPort,
  UpdateRuntimeLedgerSessionRefsCommand,
} from '../../../application/ports/outbound/runtime-ledger-session-port.js';
import {
  WorkCheckpoint,
  WorkHistoryEvent,
  type WorkCheckpointResourceSnapshot,
  type WorkCheckpointSnapshot,
  type WorkHistoryEventSnapshot,
} from '../../../domain/work-history/index.js';
import {
  inspectRuntimeLedgerSchema,
  runtimeLedgerSchemaMatchesExpectedShape,
} from './sqlite-runtime-ledger-inspector.js';
import {
  PHASE_0R_MANAGED_DOCUMENT_IDENTITIES,
  RUNTIME_LEDGER_MIGRATION_ID,
  RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT,
  SCHEMA_3_APPLICATION_INDEXES,
  SCHEMA_3_APPLICATION_TABLES,
  RUNTIME_LEDGER_V4_DDL,
  SCHEMA_3_COMPATIBILITY_DDL,
  type Phase0RSchema3CarrierKind,
} from './runtime-ledger-schema.js';

const require = createRequire(import.meta.url);
const SHA256 = /^[a-f0-9]{64}$/;
const MIGRATION_OPERATION_ID = 'migration:schema-3-to-4';
const MIGRATION_ID = RUNTIME_LEDGER_MIGRATION_ID;
const PHASE_0R_SCHEMA_3_CARRIER_KINDS = new Set<string>(
  PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.flatMap(identity => [...identity.schema3CarrierKinds]),
);

interface SqliteModule {
  readonly DatabaseSync: new (path: string) => DatabaseSyncInstance;
}

export type RuntimeLedgerFailpoint =
  | 'bootstrap:before_schema'
  | 'bootstrap:after_schema'
  | 'bootstrap:before_commit'
  | 'bootstrap:after_commit'
  | 'migration:before_recheck'
  | 'migration:after_lease'
  | 'migration:after_recheck'
  | 'migration:before_schema'
  | 'migration:after_schema'
  | 'migration:before_sessions'
  | 'migration:after_sessions'
  | 'migration:before_history_facts'
  | 'migration:after_history_facts'
  | 'migration:before_events'
  | 'migration:after_events'
  | 'migration:before_documents'
  | 'migration:after_documents'
  | 'migration:before_verification'
  | 'migration:after_verification'
  | 'migration:before_schema_state'
  | 'migration:after_schema_state'
  | 'migration:before_receipt'
  | 'migration:after_receipt'
  | 'migration:before_version_flip'
  | 'migration:after_version_flip'
  | 'migration:before_commit'
  | 'migration:after_commit'
  | 'checkpoint:after_row'
  | 'checkpoint:after_resources'
  | 'checkpoint:after_session_revision'
  | 'checkpoint:after_projection_stale'
  | 'pre_dispatch:after_event'
  | 'pre_dispatch:after_checkpoint'
  | 'pre_dispatch:after_facts'
  | 'pre_dispatch:after_session_revision'
  | 'pre_dispatch:after_projection_stale'
  | 'operation:before_commit'
  | 'operation:after_commit';

export interface CreateSqliteWorkHistoryLedgerInput {
  readonly dbPath: string;
  readonly busyTimeoutMs?: number;
  readonly now?: () => string;
  readonly failpoint?: (point: RuntimeLedgerFailpoint) => void;
  readonly onReadOnlyInspectionOpen?: () => void;
}

interface RuntimeLedgerSessionRow {
  readonly session_id: string;
  readonly revision: number;
  readonly active_slice_ref: string;
  readonly recovery_epoch: number;
}

interface OperationReceiptRow {
  readonly operation_id: string;
  readonly request_digest: string;
  readonly operation_kind: string;
  readonly session_id: string | null;
  readonly outcome: Exclude<RuntimeLedgerOperationReceipt['outcome'], 'idempotent_replay'>;
  readonly session_revision: number | null;
  readonly event_offset: number | null;
  readonly refs_json: string;
  readonly failure_code: string | null;
  readonly created_at: string;
}

interface LegacyTopology {
  readonly compositions: readonly Record<string, unknown>[];
  readonly bindings: readonly Record<string, unknown>[];
  readonly assignments: readonly Record<string, unknown>[];
  readonly claims: readonly Record<string, unknown>[];
}

interface LegacyDocumentCarrier {
  readonly kind: Phase0RSchema3CarrierKind;
  readonly sourceId: string;
  readonly sessionId: string;
  readonly row: Readonly<Record<string, unknown>>;
}

interface CurrentOwnershipClaimRow {
  readonly claim_event_id: string;
  readonly claim_logical_id: string;
  readonly assignment_revision_id: string;
  readonly scope_kind: string;
  readonly scope_ref: string;
  readonly transition: 'acquired' | 'transferred';
}

function loadSqlite(): SqliteModule | null {
  try {
    return require('node:sqlite') as SqliteModule;
  } catch {
    return null;
  }
}

function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function acceptedPreDispatchCheckpointStateDigest(input: {
  readonly checkpoint: Omit<WorkCheckpointSnapshot, 'stateDigest'>;
  readonly activeSliceRef: string;
  readonly facts: AcceptedPreDispatchCheckpointFactSet;
}): string {
  return sha256(
    stableJson({
      activeSliceRef: input.activeSliceRef,
      checkpoint: input.checkpoint,
      facts: input.facts,
    }),
  );
}

export function reconciledWorkCheckpointStateDigest(
  checkpoint: Omit<WorkCheckpointSnapshot, 'stateDigest'>,
): string {
  return sha256(stableJson(checkpoint));
}

function text(value: string | undefined, field: string): string {
  const normalized = value?.trim();
  if (!normalized) throw new Error(`invalid_${field}`);
  return normalized;
}

function mutationIdentity(command: RuntimeLedgerMutationIdentity): void {
  text(command.operationId, 'operation_id');
  if (!SHA256.test(command.requestDigest)) throw new Error('invalid_request_digest');
  text(command.sessionId, 'session_id');
  text(command.sliceRef, 'slice_ref');
  text(command.principalRef, 'principal_ref');
  text(command.correlationId, 'correlation_id');
  text(command.causationId, 'causation_id');
  if (
    !Number.isSafeInteger(command.expectedSessionRevision) ||
    command.expectedSessionRevision < 0
  ) {
    throw new Error('invalid_expected_session_revision');
  }
}

function parseStringArray(value: string): readonly string[] {
  const parsed: unknown = JSON.parse(value);
  return Array.isArray(parsed) && parsed.every(item => typeof item === 'string') ? parsed : [];
}

function nullableString(value: unknown): string | null {
  return value == null ? null : String(value);
}

function objectRecord(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : undefined;
}

function phase0rDocumentIdentity(documentId: string) {
  return PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.find(value => value.documentId === documentId);
}

function phase0rCarrierRefs(
  value: unknown,
): readonly { readonly kind: Phase0RSchema3CarrierKind; readonly ref: string }[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const refs: Array<{ kind: Phase0RSchema3CarrierKind; ref: string }> = [];
  for (const item of value) {
    const record = objectRecord(item);
    const kind = record?.['kind'];
    const ref = record?.['ref'];
    if (typeof kind !== 'string' || typeof ref !== 'string' || !ref.trim()) return undefined;
    if (!PHASE_0R_SCHEMA_3_CARRIER_KINDS.has(kind)) {
      return undefined;
    }
    refs.push({ kind: kind as Phase0RSchema3CarrierKind, ref });
  }
  return refs;
}

function pathLikeScope(kind: string): boolean {
  return kind === 'file' || kind === 'directory' || kind === 'path';
}

function scopeRefsOverlap(
  left: Pick<CurrentOwnershipClaimRow, 'scope_kind' | 'scope_ref'>,
  right: Pick<CurrentOwnershipClaimRow, 'scope_kind' | 'scope_ref'>,
): boolean {
  if (pathLikeScope(left.scope_kind) && pathLikeScope(right.scope_kind)) {
    const leftRef = left.scope_ref.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '');
    const rightRef = right.scope_ref.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '');
    return (
      leftRef === rightRef ||
      leftRef.startsWith(`${rightRef}/`) ||
      rightRef.startsWith(`${leftRef}/`)
    );
  }
  return left.scope_kind === right.scope_kind && left.scope_ref === right.scope_ref;
}

function claimCoversResource(
  claim: Pick<CurrentOwnershipClaimRow, 'scope_kind' | 'scope_ref'>,
  resourceRef: string,
): boolean {
  if (!pathLikeScope(claim.scope_kind)) return false;
  const claimRef = claim.scope_ref.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '');
  const normalizedResourceRef = resourceRef
    .replaceAll('\\', '/')
    .replace(/^\.\//, '')
    .replace(/\/$/, '');
  return claimRef === normalizedResourceRef || normalizedResourceRef.startsWith(`${claimRef}/`);
}

function sameSortedNames(actual: readonly string[], expected: readonly string[]): boolean {
  const sortedActual = [...actual].sort();
  const sortedExpected = [...expected].sort();
  return (
    sortedActual.length === sortedExpected.length &&
    sortedActual.every((name, index) => name === sortedExpected[index])
  );
}

function migrationRevisionId(kind: string, sessionId: string, sourceId: string): string {
  return `migration:${kind}:${sha256(stableJson([sessionId, sourceId]))}`;
}

function parseLegacyJson(value: unknown): unknown {
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return { invalidLegacyJsonDigest: sha256(value) };
  }
}

function legacyClaimTransition(
  state: string,
): 'acquired' | 'released' | 'transferred' | 'conflicted' | undefined {
  if (state === 'active' || state === 'acquired') return 'acquired';
  if (state === 'released') return 'released';
  if (state === 'transferred') return 'transferred';
  if (state === 'conflicted') return 'conflicted';
  return undefined;
}

function legacyCreatedAt(row: Readonly<Record<string, unknown>>): string {
  const value = row['created_at'];
  if (typeof value === 'number') return new Date(value).toISOString();
  return String(value ?? '1970-01-01T00:00:00.000Z');
}

function sqliteFailureCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return error instanceof Error ? error.message : 'unknown_sqlite_failure';
}

function isBusy(error: unknown): boolean {
  const code = sqliteFailureCode(error).toUpperCase();
  const message = error instanceof Error ? error.message.toUpperCase() : '';
  return (
    code.includes('SQLITE_BUSY') ||
    message.includes('SQLITE_BUSY') ||
    message.includes('DATABASE IS LOCKED') ||
    message.includes('DATABASE TABLE IS LOCKED')
  );
}

function rowToReceipt(row: OperationReceiptRow): RuntimeLedgerOperationReceipt {
  return {
    operationId: row.operation_id,
    requestDigest: row.request_digest,
    operationKind: row.operation_kind,
    sessionId: row.session_id ?? undefined,
    outcome: row.outcome,
    durable: true,
    sessionRevision: row.session_revision ?? undefined,
    eventOffset: row.event_offset ?? undefined,
    refs: JSON.parse(row.refs_json) as Record<string, string>,
    failureCode: row.failure_code ?? undefined,
    createdAt: row.created_at,
  };
}

function eventRowToSnapshot(row: Record<string, unknown>): WorkHistoryEventSnapshot {
  return WorkHistoryEvent.rehydrate({
    schemaVersion: 'collab-work-history-event/v1',
    eventId: String(row['event_id']),
    eventType: String(row['event_type']),
    sessionRef: String(row['session_id']),
    sliceRef: row['slice_ref'] == null ? undefined : String(row['slice_ref']),
    runRef: row['run_id'] == null ? undefined : String(row['run_id']),
    assignmentRef: row['assignment_id'] == null ? undefined : String(row['assignment_id']),
    sessionSequence: Number(row['session_sequence']),
    recoveryEpoch: Number(row['recovery_epoch']),
    correlationId: String(row['correlation_id']),
    causationId: row['causation_id'] === 'root' ? 'root' : String(row['causation_id']),
    actorRef: String(row['actor_ref']),
    authorityRef: row['authority_ref'] == null ? undefined : String(row['authority_ref']),
    classification: row['classification'] as WorkHistoryEventSnapshot['classification'],
    occurredAt: String(row['occurred_at']),
    evidenceRefs: parseStringArray(String(row['evidence_refs_json'])),
    payloadDigest: String(row['payload_digest']),
    previousEventDigest:
      row['previous_event_digest'] == null ? undefined : String(row['previous_event_digest']),
  }).toSnapshot();
}

function checkpointWithoutStateDigest(
  checkpoint: WorkCheckpointSnapshot,
): Omit<WorkCheckpointSnapshot, 'stateDigest'> {
  const { stateDigest: _stateDigest, ...withoutStateDigest } = checkpoint;
  return withoutStateDigest;
}

function validatedUniqueRefs(values: readonly string[], field: string): readonly string[] {
  const normalized = values.map(value => text(value, field));
  if (new Set(normalized).size !== normalized.length) throw new Error(`duplicate_${field}`);
  return normalized;
}

export class SqliteWorkHistoryLedger implements RuntimeSessionLedgerPort, RuntimeLedgerHealthPort {
  private db: DatabaseSyncInstance | undefined;
  private lastInitialization: RuntimeLedgerInitializationResult | undefined;

  constructor(private readonly input: CreateSqliteWorkHistoryLedgerInput) {}

  async inspectSchema(): Promise<RuntimeLedgerSchemaInspection> {
    return inspectRuntimeLedgerSchema({
      dbPath: this.input.dbPath,
      onReadOnlyOpen: this.input.onReadOnlyInspectionOpen,
    });
  }

  async initialize(): Promise<RuntimeLedgerInitializationResult> {
    const inspection = await this.inspectSchema();
    const sqlite = loadSqlite();
    if (!sqlite)
      return this.remember({ status: 'unsupported_runtime', reason: 'node_sqlite_unavailable' });

    if (inspection.kind === 'unsupported_newer') {
      return this.remember({
        status: 'unsupported_schema',
        reason: `schema_${inspection.version}`,
      });
    }
    if (
      inspection.kind === 'empty_or_missing_version' ||
      inspection.kind === 'contradictory_version'
    ) {
      return this.remember({
        status: inspection.kind,
        reason: inspection.kind === 'contradictory_version' ? inspection.reason : undefined,
      });
    }
    if (inspection.kind === 'inspection_failed') {
      return this.remember({ status: 'canonical_store_failed', reason: inspection.reason });
    }

    try {
      if (this.input.dbPath !== ':memory:')
        mkdirSync(dirname(this.input.dbPath), { recursive: true });
      this.db?.close();
      this.db = new sqlite.DatabaseSync(this.input.dbPath);
      this.configure(this.db);
      const result =
        inspection.kind === 'virgin_database'
          ? this.bootstrapVirgin(this.db)
          : inspection.kind === 'supported_schema_3'
            ? this.migrateSchema3(this.db)
            : this.remember({
                status: 'ready',
                schemaVersion: 4,
                projectionState: this.projectionState(this.db),
              });
      this.enableWal(this.db);
      return result;
    } catch (error) {
      this.db?.close();
      this.db = undefined;
      return this.remember({
        status:
          inspection.kind === 'supported_schema_3' ? 'migration_failed' : 'canonical_store_failed',
        reason: sqliteFailureCode(error),
      });
    }
  }

  async createOrResumeSession(
    command: CreateOrResumeRuntimeLedgerSessionCommand,
  ): Promise<RuntimeLedgerOperationReceipt> {
    return this.mutate(command, 'create_or_resume_session', db => {
      if (!Number.isFinite(Date.parse(command.occurredAt))) throw new Error('invalid_occurred_at');
      const existing = this.session(db, command.sessionId);
      if (!existing) {
        if (command.expectedSessionRevision !== 0)
          return this.revisionConflict(db, command, 'create_or_resume_session');
        db.prepare(
          `INSERT INTO runtime_ledger_session
             (session_id, revision, plan_ref, readiness_ref, active_slice_ref, recovery_epoch, created_at, updated_at)
           VALUES (?, 1, ?, ?, ?, 0, ?, ?)`,
        ).run(
          command.sessionId,
          command.planRef ?? null,
          command.readinessRef ?? null,
          command.activeSliceRef,
          command.occurredAt,
          command.occurredAt,
        );
        this.markProjectionStale(db, command.sessionId, 1, 0, command.occurredAt);
        return this.commitReceipt(db, command, 'create_or_resume_session', 1, undefined, {
          sessionId: command.sessionId,
        });
      }
      if (existing.revision !== command.expectedSessionRevision) {
        return this.revisionConflict(db, command, 'create_or_resume_session');
      }
      const nextRevision = existing.revision + 1;
      db.prepare(
        `UPDATE runtime_ledger_session
            SET revision = ?,
                plan_ref = COALESCE(?, plan_ref),
                readiness_ref = COALESCE(?, readiness_ref),
                active_slice_ref = ?,
                updated_at = ?
          WHERE session_id = ?`,
      ).run(
        nextRevision,
        command.planRef ?? null,
        command.readinessRef ?? null,
        command.activeSliceRef,
        command.occurredAt,
        command.sessionId,
      );
      this.markProjectionStale(
        db,
        command.sessionId,
        nextRevision,
        this.lastEventOffset(db, command.sessionId),
        command.occurredAt,
      );
      return this.commitReceipt(db, command, 'create_or_resume_session', nextRevision, undefined, {
        sessionId: command.sessionId,
      });
    });
  }

  async updateSessionRefs(
    command: UpdateRuntimeLedgerSessionRefsCommand,
  ): Promise<RuntimeLedgerOperationReceipt> {
    return this.mutate(command, 'update_session_refs', db => {
      if (!Number.isFinite(Date.parse(command.occurredAt))) throw new Error('invalid_occurred_at');
      const session = this.requireExpectedSession(db, command, 'update_session_refs');
      if ('outcome' in session) return session;
      const nextRevision = session.revision + 1;
      db.prepare(
        `UPDATE runtime_ledger_session
            SET revision = ?, plan_ref = COALESCE(?, plan_ref), readiness_ref = COALESCE(?, readiness_ref),
                active_slice_ref = COALESCE(?, active_slice_ref), updated_at = ?
          WHERE session_id = ?`,
      ).run(
        nextRevision,
        command.planRef ?? null,
        command.readinessRef ?? null,
        command.activeSliceRef ?? null,
        command.occurredAt,
        command.sessionId,
      );
      this.markProjectionStale(
        db,
        command.sessionId,
        nextRevision,
        this.lastEventOffset(db, command.sessionId),
        command.occurredAt,
      );
      return this.commitReceipt(db, command, 'update_session_refs', nextRevision, undefined, {});
    });
  }

  async appendEvent(
    command: AppendWorkHistoryEventCommand,
  ): Promise<RuntimeLedgerOperationReceipt> {
    return this.mutate(command, 'append_work_history_event', db => {
      const event = WorkHistoryEvent.rehydrate(command.event).toSnapshot();
      if (event.sessionRef !== command.sessionId || event.sliceRef !== command.sliceRef) {
        return this.rejected(db, command, 'append_work_history_event', 'event_identity_mismatch');
      }
      const session = this.requireExpectedSession(db, command, 'append_work_history_event');
      if ('outcome' in session) return session;
      const previousRows = db
        .prepare(
          `SELECT * FROM work_history_event WHERE session_id = ? ORDER BY session_sequence DESC LIMIT 1`,
        )
        .all(command.sessionId) as Array<Record<string, unknown>>;
      const previous = previousRows[0] ? eventRowToSnapshot(previousRows[0]) : undefined;
      const expectedSequence = previous ? previous.sessionSequence + 1 : 1;
      const expectedDigest = previous ? sha256(stableJson(previous)) : undefined;
      if (
        event.sessionSequence !== expectedSequence ||
        event.previousEventDigest !== expectedDigest ||
        event.recoveryEpoch !==
          Number(
            (
              db
                .prepare('SELECT recovery_epoch FROM runtime_ledger_session WHERE session_id = ?')
                .get(command.sessionId) as { recovery_epoch: number }
            ).recovery_epoch,
          )
      ) {
        return this.rejected(
          db,
          command,
          'append_work_history_event',
          'event_order_or_chain_mismatch',
        );
      }
      const result = db
        .prepare(
          `INSERT INTO work_history_event
           (event_id, session_id, event_type, slice_ref, run_id, assignment_id, session_sequence,
            recovery_epoch, correlation_id, causation_id, actor_ref, authority_ref, classification,
            occurred_at, evidence_refs_json, payload_digest, previous_event_digest)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          event.eventId,
          event.sessionRef,
          event.eventType,
          event.sliceRef ?? null,
          event.runRef ?? null,
          event.assignmentRef ?? null,
          event.sessionSequence,
          event.recoveryEpoch,
          event.correlationId,
          event.causationId,
          event.actorRef,
          event.authorityRef ?? null,
          event.classification,
          event.occurredAt,
          JSON.stringify(event.evidenceRefs),
          event.payloadDigest,
          event.previousEventDigest ?? null,
        );
      const eventOffset = Number(result.lastInsertRowid);
      const nextRevision = session.revision + 1;
      db.prepare(
        'UPDATE runtime_ledger_session SET revision = ?, updated_at = ? WHERE session_id = ?',
      ).run(nextRevision, event.occurredAt, command.sessionId);
      this.markProjectionStale(db, command.sessionId, nextRevision, eventOffset, event.occurredAt);
      return this.commitReceipt(
        db,
        command,
        'append_work_history_event',
        nextRevision,
        eventOffset,
        {
          eventId: event.eventId,
        },
      );
    });
  }

  async appendCheckpoint(
    command: AppendWorkCheckpointCommand,
  ): Promise<RuntimeLedgerOperationReceipt> {
    return this.mutate(command, 'append_work_checkpoint', db => {
      const checkpoint = WorkCheckpoint.rehydrate(command.checkpoint).toSnapshot();
      if (
        checkpoint.sessionRef !== command.sessionId ||
        checkpoint.sliceRef !== command.sliceRef ||
        checkpoint.runRef !== command.runId
      ) {
        return this.rejected(db, command, 'append_work_checkpoint', 'checkpoint_identity_mismatch');
      }
      const session = this.requireExpectedSession(db, command, 'append_work_checkpoint');
      if ('outcome' in session) return session;
      const claimFailure = this.verifyCheckpointClaimSelection(
        db,
        command.sessionId,
        checkpoint.resourceSnapshots,
        checkpoint.resourceSnapshots.map(resource => resource.ownershipClaimRef),
        'checkpoint',
      );
      if (claimFailure) {
        return this.rejected(db, command, 'append_work_checkpoint', claimFailure);
      }
      const lastEventRow = db
        .prepare(
          `SELECT * FROM work_history_event
            WHERE session_id = ?
            ORDER BY session_sequence DESC
            LIMIT 1`,
        )
        .get(command.sessionId) as Record<string, unknown> | undefined;
      const cursor = this.cursor(command.sessionId);
      if (
        checkpoint.sessionRevision !== session.revision ||
        checkpoint.recoveryEpoch !== session.recovery_epoch ||
        checkpoint.canonicalEventOffset !== this.lastEventOffset(db, command.sessionId) ||
        !lastEventRow ||
        checkpoint.sessionSequence !== Number(lastEventRow['session_sequence']) ||
        cursor?.['state'] !== 'fresh' ||
        Number(cursor['session_revision']) !== session.revision ||
        Number(cursor['event_offset']) !== checkpoint.canonicalEventOffset ||
        checkpoint.projectionRevision !== Number(cursor['session_revision']) ||
        !this.cursorHasPublishedGeneration(cursor)
      ) {
        return this.rejected(
          db,
          command,
          'append_work_checkpoint',
          'checkpoint_position_or_projection_mismatch',
        );
      }
      if (
        checkpoint.stateDigest !==
        reconciledWorkCheckpointStateDigest(checkpointWithoutStateDigest(checkpoint))
      ) {
        return this.rejected(
          db,
          command,
          'append_work_checkpoint',
          'checkpoint_state_digest_mismatch',
        );
      }
      for (const resource of checkpoint.resourceSnapshots) {
        const failure = this.verifyCheckpointResource(resource);
        if (failure) return this.rejected(db, command, 'append_work_checkpoint', failure);
      }
      db.prepare(
        `INSERT INTO work_checkpoint
           (checkpoint_id, checkpoint_kind, session_id, slice_ref, run_id, recovery_epoch,
            canonical_event_offset, session_sequence, session_revision, projection_revision,
            state_digest, source_revision_ref, validation_refs_json, decision_refs_json,
            external_refs_json, continuation_ref, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        checkpoint.checkpointId,
        checkpoint.checkpointKind,
        checkpoint.sessionRef,
        checkpoint.sliceRef,
        checkpoint.runRef,
        checkpoint.recoveryEpoch,
        checkpoint.canonicalEventOffset,
        checkpoint.sessionSequence,
        checkpoint.sessionRevision,
        checkpoint.projectionRevision,
        checkpoint.stateDigest,
        checkpoint.sourceRevisionRef ?? null,
        JSON.stringify(checkpoint.validationRefs),
        JSON.stringify(checkpoint.decisionRefs),
        JSON.stringify(checkpoint.externalEffectRefs),
        checkpoint.continuationRef,
        checkpoint.createdAt,
        checkpoint.createdBy,
      );
      this.input.failpoint?.('checkpoint:after_row');
      const resourceInsert = db.prepare(
        `INSERT INTO work_checkpoint_resource
           (checkpoint_id, resource_ref, ownership_claim_ref, content_digest, artifact_ref, recovery)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const resource of checkpoint.resourceSnapshots) {
        if (resource.recovery === 'restorable') {
          const artifactBytes = this.readCheckpointArtifact(resource);
          if (!artifactBytes) throw new Error('checkpoint_artifact_changed_inside_transaction');
          db.prepare(
            `INSERT OR IGNORE INTO immutable_artifact
               (content_digest, relative_path, byte_length, media_type, classification, created_at)
             VALUES (?, ?, ?, 'application/octet-stream', 'internal', ?)`,
          ).run(
            resource.contentDigest,
            `objects/sha256/${resource.contentDigest}`,
            artifactBytes.byteLength,
            checkpoint.createdAt,
          );
        }
        resourceInsert.run(
          checkpoint.checkpointId,
          resource.resourceRef,
          resource.ownershipClaimRef,
          resource.contentDigest,
          resource.artifactRef ?? null,
          resource.recovery,
        );
      }
      this.input.failpoint?.('checkpoint:after_resources');
      const nextRevision = session.revision + 1;
      db.prepare(
        'UPDATE runtime_ledger_session SET revision = ?, updated_at = ? WHERE session_id = ?',
      ).run(nextRevision, checkpoint.createdAt, command.sessionId);
      this.input.failpoint?.('checkpoint:after_session_revision');
      this.markProjectionStale(
        db,
        command.sessionId,
        nextRevision,
        checkpoint.canonicalEventOffset,
        checkpoint.createdAt,
      );
      this.input.failpoint?.('checkpoint:after_projection_stale');
      return this.commitReceipt(
        db,
        command,
        'append_work_checkpoint',
        nextRevision,
        checkpoint.canonicalEventOffset,
        {
          checkpointId: checkpoint.checkpointId,
        },
      );
    });
  }

  async commitAcceptedPreDispatchCheckpoint(
    command: CommitAcceptedPreDispatchCheckpointCommand,
  ): Promise<RuntimeLedgerOperationReceipt> {
    return this.mutate(command, 'commit_accepted_pre_dispatch_checkpoint', db => {
      const checkpoint = WorkCheckpoint.rehydrate(command.checkpoint).toSnapshot();
      const checkpointEvent = WorkHistoryEvent.rehydrate(command.checkpointEvent).toSnapshot();
      const session = this.requireExpectedSession(
        db,
        command,
        'commit_accepted_pre_dispatch_checkpoint',
      );
      if ('outcome' in session) return session;
      if (
        !command.runId ||
        !command.assignmentId ||
        checkpoint.sessionRef !== command.sessionId ||
        checkpoint.sliceRef !== command.sliceRef ||
        checkpoint.runRef !== command.runId ||
        checkpointEvent.sessionRef !== command.sessionId ||
        checkpointEvent.sliceRef !== command.sliceRef ||
        checkpointEvent.runRef !== command.runId ||
        checkpointEvent.assignmentRef !== command.assignmentId ||
        checkpointEvent.eventType !== 'pre_dispatch_checkpoint_accepted' ||
        checkpointEvent.correlationId !== command.correlationId ||
        checkpointEvent.causationId !== command.causationId ||
        checkpointEvent.authorityRef !== command.authorityRef ||
        checkpoint.createdBy !== checkpointEvent.actorRef ||
        checkpoint.createdAt !== checkpointEvent.occurredAt
      ) {
        return this.rejected(
          db,
          command,
          'commit_accepted_pre_dispatch_checkpoint',
          'pre_dispatch_identity_mismatch',
        );
      }
      const factFailure = this.verifyAcceptedPreDispatchFacts(db, command);
      if (factFailure) {
        return this.rejected(db, command, 'commit_accepted_pre_dispatch_checkpoint', factFailure);
      }
      const previousRows = db
        .prepare(
          `SELECT * FROM work_history_event WHERE session_id = ? ORDER BY session_sequence DESC LIMIT 1`,
        )
        .all(command.sessionId) as Array<Record<string, unknown>>;
      const previous = previousRows[0] ? eventRowToSnapshot(previousRows[0]) : undefined;
      const previousOffset = this.lastEventOffset(db, command.sessionId);
      const expectedSequence = previous ? previous.sessionSequence + 1 : 1;
      const expectedPreviousDigest = previous ? sha256(stableJson(previous)) : undefined;
      const cursor = this.cursor(command.sessionId);
      if (
        checkpoint.sessionRevision !== session.revision ||
        session.active_slice_ref !== command.sliceRef ||
        checkpoint.recoveryEpoch !== session.recovery_epoch ||
        checkpoint.sessionSequence !== expectedSequence ||
        checkpointEvent.sessionSequence !== expectedSequence ||
        checkpointEvent.recoveryEpoch !== session.recovery_epoch ||
        checkpointEvent.previousEventDigest !== expectedPreviousDigest ||
        cursor?.['state'] !== 'fresh' ||
        Number(cursor['session_revision']) !== session.revision ||
        Number(cursor['event_offset']) !== previousOffset ||
        checkpoint.projectionRevision !== Number(cursor['session_revision']) ||
        !this.cursorHasPublishedGeneration(cursor)
      ) {
        return this.rejected(
          db,
          command,
          'commit_accepted_pre_dispatch_checkpoint',
          'pre_dispatch_position_or_projection_mismatch',
        );
      }
      const expectedStateDigest = acceptedPreDispatchCheckpointStateDigest({
        checkpoint: checkpointWithoutStateDigest(checkpoint),
        activeSliceRef: session.active_slice_ref,
        facts: command.facts,
      });
      if (checkpoint.stateDigest !== expectedStateDigest) {
        return this.rejected(
          db,
          command,
          'commit_accepted_pre_dispatch_checkpoint',
          'pre_dispatch_state_digest_mismatch',
        );
      }
      if (
        checkpointEvent.payloadDigest !== checkpoint.stateDigest ||
        command.facts.ownerDecisionRefs.some(ref => !checkpoint.decisionRefs.includes(ref))
      ) {
        return this.rejected(
          db,
          command,
          'commit_accepted_pre_dispatch_checkpoint',
          'pre_dispatch_event_or_decision_reconciliation_mismatch',
        );
      }
      const expectedEventOffset = Number(
        (
          db
            .prepare(
              `SELECT COALESCE((SELECT seq FROM sqlite_sequence WHERE name = 'work_history_event'), 0) + 1 AS value`,
            )
            .get() as { value: number }
        ).value,
      );
      if (checkpoint.canonicalEventOffset !== expectedEventOffset) {
        return this.rejected(
          db,
          command,
          'commit_accepted_pre_dispatch_checkpoint',
          'pre_dispatch_event_offset_mismatch',
        );
      }
      for (const resource of checkpoint.resourceSnapshots) {
        const failure = this.verifyCheckpointResource(resource);
        if (failure) {
          return this.rejected(db, command, 'commit_accepted_pre_dispatch_checkpoint', failure);
        }
      }
      const eventResult = db
        .prepare(
          `INSERT INTO work_history_event
           (event_id, session_id, event_type, slice_ref, run_id, assignment_id, session_sequence,
            recovery_epoch, correlation_id, causation_id, actor_ref, authority_ref, classification,
            occurred_at, evidence_refs_json, payload_digest, previous_event_digest)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          checkpointEvent.eventId,
          checkpointEvent.sessionRef,
          checkpointEvent.eventType,
          checkpointEvent.sliceRef ?? null,
          checkpointEvent.runRef ?? null,
          checkpointEvent.assignmentRef ?? null,
          checkpointEvent.sessionSequence,
          checkpointEvent.recoveryEpoch,
          checkpointEvent.correlationId,
          checkpointEvent.causationId,
          checkpointEvent.actorRef,
          checkpointEvent.authorityRef ?? null,
          checkpointEvent.classification,
          checkpointEvent.occurredAt,
          JSON.stringify(checkpointEvent.evidenceRefs),
          checkpointEvent.payloadDigest,
          checkpointEvent.previousEventDigest ?? null,
        );
      const eventOffset = Number(eventResult.lastInsertRowid);
      if (checkpoint.canonicalEventOffset !== eventOffset)
        throw new Error('pre_dispatch_event_offset_changed_inside_transaction');
      this.input.failpoint?.('pre_dispatch:after_event');
      this.insertCheckpointRows(db, checkpoint);
      this.input.failpoint?.('pre_dispatch:after_checkpoint');
      db.prepare(
        `INSERT INTO pre_dispatch_checkpoint_fact
           (checkpoint_id, checkpoint_event_id, candidate_envelope_ref, effective_envelope_ref,
            owner_decision_refs_json, composition_revision_ref, binding_revision_refs_json,
            assignment_revision_refs_json, ownership_claim_event_refs_json,
            evidence_requirement_refs_json, human_gate_refs_json, requested_effect_refs_json,
            allowed_effect_refs_json, degraded_outcome_refs_json, unresolved_outcome_refs_json,
            created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        checkpoint.checkpointId,
        checkpointEvent.eventId,
        command.facts.candidateEnvelopeRef,
        command.facts.effectiveEnvelopeRef,
        JSON.stringify(command.facts.ownerDecisionRefs),
        command.facts.compositionRevisionRef,
        JSON.stringify(command.facts.bindingRevisionRefs),
        JSON.stringify(command.facts.assignmentRevisionRefs),
        JSON.stringify(command.facts.ownershipClaimEventRefs),
        JSON.stringify(command.facts.evidenceRequirementRefs),
        JSON.stringify(command.facts.humanGateRefs),
        JSON.stringify(command.facts.requestedEffectRefs),
        JSON.stringify(command.facts.allowedEffectRefs),
        JSON.stringify(command.facts.degradedOutcomeRefs),
        JSON.stringify(command.facts.unresolvedOutcomeRefs),
        checkpoint.createdAt,
      );
      this.input.failpoint?.('pre_dispatch:after_facts');
      const nextRevision = session.revision + 1;
      db.prepare(
        'UPDATE runtime_ledger_session SET revision = ?, updated_at = ? WHERE session_id = ?',
      ).run(nextRevision, checkpoint.createdAt, command.sessionId);
      this.input.failpoint?.('pre_dispatch:after_session_revision');
      this.markProjectionStale(
        db,
        command.sessionId,
        nextRevision,
        eventOffset,
        checkpoint.createdAt,
      );
      this.input.failpoint?.('pre_dispatch:after_projection_stale');
      return this.commitReceipt(
        db,
        command,
        'commit_accepted_pre_dispatch_checkpoint',
        nextRevision,
        eventOffset,
        { checkpointId: checkpoint.checkpointId, checkpointEventId: checkpointEvent.eventId },
      );
    });
  }

  async findOperationReceipt(operationId: string): Promise<RuntimeLedgerOperationReceipt | null> {
    const db = this.requireDatabase();
    const row = db
      .prepare('SELECT * FROM operation_receipt WHERE operation_id = ?')
      .get(operationId) as OperationReceiptRow | undefined;
    return row ? rowToReceipt(row) : null;
  }

  async readProjectionSnapshot(sessionId: string): Promise<RuntimeLedgerProjectionSnapshot | null> {
    const db = this.requireDatabase();
    const session = this.session(db, sessionId);
    if (!session) return null;
    const eventRows = db
      .prepare('SELECT * FROM work_history_event WHERE session_id = ? ORDER BY event_offset')
      .all(sessionId) as Array<Record<string, unknown>>;
    const checkpointRows = db
      .prepare(
        'SELECT * FROM work_checkpoint WHERE session_id = ? ORDER BY canonical_event_offset, created_at, checkpoint_id',
      )
      .all(sessionId) as Array<Record<string, unknown>>;
    const checkpoints = checkpointRows.map(row => this.checkpointSnapshot(db, row));
    return {
      sessionId,
      sessionRevision: session.revision,
      lastEventOffset: this.lastEventOffset(db, sessionId),
      events: eventRows.map(eventRowToSnapshot),
      checkpoints,
    };
  }

  async inspectHealth() {
    const inspection = await this.inspectSchema();
    const projectionState = this.db ? this.projectionState(this.db) : 'rebuild_required';
    const ready = inspection.kind === 'supported_schema_4';
    return {
      schemaInspection: inspection.kind,
      supportedSchemaVersion: ready ? (4 as const) : undefined,
      canonicalWriteReadiness: ready
        ? ('ready' as const)
        : inspection.kind === 'supported_schema_3'
          ? ('migration_required' as const)
          : ('failed' as const),
      writersActive: false as const,
      migrationState:
        inspection.kind === 'supported_schema_3'
          ? ('required' as const)
          : this.lastInitialization?.status === 'migration_failed'
            ? ('failed' as const)
            : ('not_required' as const),
      projectionState:
        projectionState === 'fresh' ? ('fresh' as const) : ('rebuild_required' as const),
      reason: this.lastInitialization?.reason,
    };
  }

  close(): void {
    this.db?.close();
    this.db = undefined;
  }

  cursor(sessionId: string): Record<string, unknown> | undefined {
    return this.requireDatabase()
      .prepare(
        `SELECT * FROM projection_cursor WHERE session_id = ? AND projection_name = 'work_history'`,
      )
      .get(sessionId) as Record<string, unknown> | undefined;
  }

  compareAndSetProjectionFresh(input: {
    readonly sessionId: string;
    readonly sessionRevision: number;
    readonly eventOffset: number;
    readonly generationId: string;
    readonly manifestDigest: string;
    readonly generationDigest: string;
    readonly pointerDigest: string;
  }): boolean {
    const db = this.requireDatabase();
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = db
        .prepare(
          `UPDATE projection_cursor
            SET state = 'fresh', generation_id = ?, manifest_digest = ?, generation_digest = ?,
                pointer_digest = ?, last_error = NULL, updated_at = ?
          WHERE session_id = ? AND projection_name = 'work_history'
            AND session_revision = ? AND event_offset = ?`,
        )
        .run(
          input.generationId,
          input.manifestDigest,
          input.generationDigest,
          input.pointerDigest,
          this.now(),
          input.sessionId,
          input.sessionRevision,
          input.eventOffset,
        );
      db.exec('COMMIT');
      return Number(result.changes) === 1;
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        /* transaction already closed */
      }
      throw error;
    }
  }

  markProjectionFailed(sessionId: string, failureCode: string): void {
    const db = this.requireDatabase();
    db.prepare(
      `UPDATE projection_cursor SET state = 'rebuild_failed', last_error = ?, updated_at = ?
        WHERE session_id = ? AND projection_name = 'work_history'`,
    ).run(failureCode, this.now(), sessionId);
  }

  markProjectionOrphanReview(sessionId: string): void {
    this.requireDatabase()
      .prepare(
        `UPDATE projection_cursor SET state = 'orphan_review_required', updated_at = ?
          WHERE session_id = ? AND projection_name = 'work_history'`,
      )
      .run(this.now(), sessionId);
  }

  private remember(result: RuntimeLedgerInitializationResult): RuntimeLedgerInitializationResult {
    this.lastInitialization = result;
    return result;
  }

  private configure(db: DatabaseSyncInstance): void {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(`PRAGMA busy_timeout = ${Math.max(0, this.input.busyTimeoutMs ?? 1000)};`);
  }

  private enableWal(db: DatabaseSyncInstance): void {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      /* in-memory SQLite may not support WAL */
    }
  }

  private bootstrapVirgin(db: DatabaseSyncInstance): RuntimeLedgerInitializationResult {
    db.exec('BEGIN IMMEDIATE');
    try {
      this.input.failpoint?.('bootstrap:before_schema');
      db.exec(RUNTIME_LEDGER_V4_DDL);
      db.exec(SCHEMA_3_COMPATIBILITY_DDL);
      this.input.failpoint?.('bootstrap:after_schema');
      db.prepare(
        `INSERT INTO runtime_schema_state
           (singleton_id, version, migration_id, applied_digest, migration_status, applied_at)
         VALUES (1, 4, ?, ?, 'accepted', ?)`,
      ).run(MIGRATION_ID, sha256(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT), this.now());
      db.exec('PRAGMA user_version = 4;');
      this.input.failpoint?.('bootstrap:before_commit');
      db.exec('COMMIT');
      this.input.failpoint?.('bootstrap:after_commit');
      return this.remember({
        status: 'virgin_database',
        schemaVersion: 4,
        projectionState: 'fresh',
      });
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        /* failpoint may occur after commit */
      }
      throw error;
    }
  }

  private migrateSchema3(db: DatabaseSyncInstance): RuntimeLedgerInitializationResult {
    this.input.failpoint?.('migration:before_recheck');
    db.exec('BEGIN EXCLUSIVE');
    try {
      this.input.failpoint?.('migration:after_lease');
      this.assertSchema3FingerprintUnderLease(db);
      this.input.failpoint?.('migration:after_recheck');
      const topology = this.readAndValidateLegacyTopology(db);
      this.input.failpoint?.('migration:before_schema');
      db.exec(RUNTIME_LEDGER_V4_DDL);
      this.input.failpoint?.('migration:after_schema');
      this.input.failpoint?.('migration:before_sessions');
      const sessions = db
        .prepare(
          `SELECT s.session_id,
                COALESCE(w.revision, 0) AS revision,
                w.plan_ref,
                w.readiness_ref,
                w.active_slice_ref,
                COALESCE(w.created_at, datetime(s.created_at / 1000, 'unixepoch')) AS created_at,
                COALESCE(w.updated_at, datetime(s.last_active_at / 1000, 'unixepoch')) AS updated_at
           FROM session s LEFT JOIN work_session w ON w.session_id = s.session_id
          UNION
         SELECT w.session_id, w.revision, w.plan_ref, w.readiness_ref, w.active_slice_ref,
                w.created_at, w.updated_at
           FROM work_session w LEFT JOIN session s ON s.session_id = w.session_id
          WHERE s.session_id IS NULL
          ORDER BY 1`,
        )
        .all() as Array<Record<string, unknown>>;
      const insertSession = db.prepare(
        `INSERT INTO runtime_ledger_session
           (session_id, revision, plan_ref, readiness_ref, active_slice_ref, recovery_epoch, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      );
      const insertCursor = db.prepare(
        `INSERT INTO projection_cursor
           (session_id, projection_name, session_revision, event_offset, state, updated_at)
         VALUES (?, 'work_history', ?, 0, 'rebuild_required', ?)`,
      );
      for (const row of sessions) {
        const sessionId = String(row['session_id']);
        const revision = Number(row['revision']);
        const createdAt = String(row['created_at']);
        const updatedAt = String(row['updated_at']);
        insertSession.run(
          sessionId,
          revision,
          nullableString(row['plan_ref']),
          nullableString(row['readiness_ref']),
          nullableString(row['active_slice_ref']) ?? `migration:unresolved:${sessionId}`,
          createdAt,
          updatedAt,
        );
        insertCursor.run(sessionId, revision, updatedAt);
        if (row['active_slice_ref'] == null) {
          db.prepare(
            `INSERT INTO migration_finding
               (finding_id, session_id, finding_kind, source_ref, details_digest, resolution, created_at)
             VALUES (?, ?, 'missing_active_slice_ref', ?, ?, 'unresolved', ?)`,
          ).run(
            `migration-finding:active-slice:${sha256(sessionId)}`,
            sessionId,
            `schema3:work_session:${sessionId}`,
            sha256(`missing_active_slice_ref:${sessionId}`),
            updatedAt,
          );
        }
      }
      this.input.failpoint?.('migration:after_sessions');
      this.input.failpoint?.('migration:before_history_facts');
      this.backfillLegacyTopology(db, topology);
      this.input.failpoint?.('migration:after_history_facts');
      this.input.failpoint?.('migration:before_events');
      const legacyEvents = db
        .prepare('SELECT * FROM session_event ORDER BY session_id, event_offset')
        .all() as Array<Record<string, unknown>>;
      const sequenceBySession = new Map<string, number>();
      const previousBySession = new Map<string, string>();
      const insertEvent = db.prepare(
        `INSERT INTO work_history_event
           (event_id, session_id, event_type, slice_ref, run_id, assignment_id, session_sequence,
            recovery_epoch, correlation_id, causation_id, actor_ref, classification, occurred_at,
            evidence_refs_json, payload_digest, previous_event_digest)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'legacy:schema-3', 'restricted', ?, '[]', ?, ?)`,
      );
      for (const row of legacyEvents) {
        const sessionId = String(row['session_id']);
        if (!sessions.some(session => String(session['session_id']) === sessionId)) {
          throw new Error('dangling_legacy_event_session');
        }
        const sequence = (sequenceBySession.get(sessionId) ?? 0) + 1;
        const eventId = String(row['event_id']);
        const snapshotDigest = sha256(String(row['payload_json'] ?? ''));
        insertEvent.run(
          eventId,
          sessionId,
          String(row['type']),
          nullableString(row['slice_ref']),
          nullableString(row['run_id']),
          nullableString(row['assignment_id']),
          sequence,
          nullableString(row['correlation_id']) ?? `migration:${eventId}`,
          nullableString(row['causation_id']) ?? 'root',
          String(row['created_at']),
          snapshotDigest,
          previousBySession.get(sessionId) ?? null,
        );
        const migratedSnapshot = eventRowToSnapshot(
          db.prepare('SELECT * FROM work_history_event WHERE event_id = ?').get(eventId) as Record<
            string,
            unknown
          >,
        );
        previousBySession.set(sessionId, sha256(stableJson(migratedSnapshot)));
        sequenceBySession.set(sessionId, sequence);
      }
      for (const row of sessions) {
        const sessionId = String(row['session_id']);
        const sequence = (sequenceBySession.get(sessionId) ?? 0) + 1;
        const migrationEventId = `migration-event:${sha256(sessionId)}`;
        insertEvent.run(
          migrationEventId,
          sessionId,
          'schema_migrated',
          nullableString(row['active_slice_ref']),
          null,
          null,
          sequence,
          `migration:${MIGRATION_ID}`,
          previousBySession.has(sessionId) ? `migration:after:${sessionId}` : 'root',
          this.now(),
          sha256(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT),
          previousBySession.get(sessionId) ?? null,
        );
        const migratedSnapshot = eventRowToSnapshot(
          db
            .prepare('SELECT * FROM work_history_event WHERE event_id = ?')
            .get(migrationEventId) as Record<string, unknown>,
        );
        previousBySession.set(sessionId, sha256(stableJson(migratedSnapshot)));
        sequenceBySession.set(sessionId, sequence);
        db.prepare(
          `UPDATE projection_cursor SET event_offset = ? WHERE session_id = ? AND projection_name = 'work_history'`,
        ).run(this.lastEventOffset(db, sessionId), sessionId);
      }
      this.input.failpoint?.('migration:after_events');
      this.input.failpoint?.('migration:before_documents');
      this.backfillLegacyManagedDocuments(db, sessions);
      this.input.failpoint?.('migration:after_documents');
      this.input.failpoint?.('migration:before_verification');
      const foreignKeyFailures = db.prepare('PRAGMA foreign_key_check').all();
      if (foreignKeyFailures.length > 0) throw new Error('migration_foreign_key_failure');
      this.verifyLegacyBackfillCounts(db, topology, sessions.length, legacyEvents.length);
      if (!runtimeLedgerSchemaMatchesExpectedShape(db, 4)) {
        throw new Error('migration_schema_4_shape_mismatch');
      }
      this.input.failpoint?.('migration:after_verification');
      const now = this.now();
      this.input.failpoint?.('migration:before_schema_state');
      db.prepare(
        `INSERT INTO runtime_schema_state
           (singleton_id, version, migration_id, applied_digest, migration_status, applied_at)
         VALUES (1, 4, ?, ?, 'accepted', ?)`,
      ).run(MIGRATION_ID, sha256(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT), now);
      this.input.failpoint?.('migration:after_schema_state');
      this.input.failpoint?.('migration:before_receipt');
      db.prepare(
        `INSERT INTO operation_receipt
           (operation_id, request_digest, operation_kind, outcome, refs_json, created_at)
         VALUES (?, ?, 'schema_migration', 'committed', ?, ?)`,
      ).run(
        MIGRATION_OPERATION_ID,
        sha256(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT),
        JSON.stringify({ from: '3', to: '4' }),
        now,
      );
      this.input.failpoint?.('migration:after_receipt');
      this.input.failpoint?.('migration:before_version_flip');
      db.exec('DELETE FROM runtime_schema_version;');
      db.exec('PRAGMA user_version = 4;');
      this.input.failpoint?.('migration:after_version_flip');
      this.input.failpoint?.('migration:before_commit');
      db.exec('COMMIT');
      this.input.failpoint?.('migration:after_commit');
      return this.remember({
        status: 'ready',
        schemaVersion: 4,
        migratedFrom: 3,
        projectionState: sessions.length > 0 ? 'rebuild_required' : 'fresh',
      });
    } catch (error) {
      try {
        db.exec('ROLLBACK');
      } catch {
        /* failpoint may occur after commit */
      }
      throw error;
    }
  }

  private assertSchema3FingerprintUnderLease(db: DatabaseSyncInstance): void {
    const tables = (
      db
        .prepare(
          `SELECT name FROM sqlite_master
            WHERE type IN ('table', 'view')
            ORDER BY name`,
        )
        .all() as Array<{ name: string }>
    )
      .map(row => row.name)
      .filter(name => !name.startsWith('sqlite_') && !name.startsWith('recall_fts_'));
    const indexes = (
      db
        .prepare(
          `SELECT name FROM sqlite_master
            WHERE type = 'index' AND sql IS NOT NULL
            ORDER BY name`,
        )
        .all() as Array<{ name: string }>
    ).map(row => row.name);
    const versions = db.prepare('SELECT version FROM runtime_schema_version').all() as Array<{
      version: number;
    }>;
    const userVersion = Number(
      (db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined)
        ?.user_version ?? 0,
    );
    if (
      !sameSortedNames(tables, SCHEMA_3_APPLICATION_TABLES) ||
      !sameSortedNames(indexes, SCHEMA_3_APPLICATION_INDEXES) ||
      !runtimeLedgerSchemaMatchesExpectedShape(db, 3) ||
      versions.length !== 1 ||
      Number(versions[0]?.version) !== 3 ||
      (userVersion !== 0 && userVersion !== 3)
    ) {
      throw new Error('schema_changed_under_migration_lease');
    }
  }

  private readAndValidateLegacyTopology(db: DatabaseSyncInstance): LegacyTopology {
    const topology: LegacyTopology = {
      compositions: db
        .prepare(
          'SELECT * FROM composition_snapshot ORDER BY session_id, resolved_at, composition_id',
        )
        .all() as Array<Record<string, unknown>>,
      bindings: db
        .prepare('SELECT * FROM agent_binding ORDER BY session_id, composition_id, binding_id')
        .all() as Array<Record<string, unknown>>,
      assignments: db
        .prepare('SELECT * FROM assignment ORDER BY session_id, updated_at, assignment_id')
        .all() as Array<Record<string, unknown>>,
      claims: db
        .prepare('SELECT * FROM ownership_claim ORDER BY session_id, updated_at, claim_id')
        .all() as Array<Record<string, unknown>>,
    };
    const sessionIds = new Set(
      (
        db
          .prepare('SELECT session_id FROM session UNION SELECT session_id FROM work_session')
          .all() as Array<{ session_id: string }>
      ).map(row => row.session_id),
    );
    const compositions = new Map(
      topology.compositions.map(row => [String(row['composition_id']), String(row['session_id'])]),
    );
    const bindings = new Map(
      topology.bindings.map(row => [String(row['binding_id']), String(row['session_id'])]),
    );
    const assignments = new Map(
      topology.assignments.map(row => [String(row['assignment_id']), String(row['session_id'])]),
    );
    const claims = new Map(
      topology.claims.map(row => [String(row['claim_id']), String(row['session_id'])]),
    );
    const findings: string[] = [];
    for (const row of topology.compositions) {
      if (!sessionIds.has(String(row['session_id']))) findings.push('composition_dangling_session');
    }
    for (const row of topology.bindings) {
      const sessionId = String(row['session_id']);
      if (compositions.get(String(row['composition_id'])) !== sessionId) {
        findings.push('binding_dangling_or_cross_session_composition');
      }
      const parent = nullableString(row['parent_binding_id']);
      const validator = nullableString(row['validator_binding_id']);
      if (parent && bindings.get(parent) !== sessionId) findings.push('binding_dangling_parent');
      if (validator && bindings.get(validator) !== sessionId)
        findings.push('binding_dangling_validator');
    }
    for (const row of topology.assignments) {
      const sessionId = String(row['session_id']);
      if (bindings.get(String(row['binding_id'])) !== sessionId) {
        findings.push('assignment_dangling_or_cross_session_binding');
      }
      const parent = nullableString(row['parent_assignment_id']);
      if (parent && assignments.get(parent) !== sessionId)
        findings.push('assignment_dangling_parent');
    }
    for (const row of topology.claims) {
      const sessionId = String(row['session_id']);
      if (assignments.get(String(row['assignment_id'])) !== sessionId) {
        findings.push('claim_dangling_or_cross_session_assignment');
      }
      const transferredFrom = nullableString(row['transferred_from_claim_id']);
      if (transferredFrom && claims.get(transferredFrom) !== sessionId) {
        findings.push('claim_dangling_transfer_source');
      }
      if (!legacyClaimTransition(String(row['state']))) findings.push('claim_impossible_status');
    }
    if (findings.length > 0) {
      throw new Error(`migration_unresolved_findings:${[...new Set(findings)].sort().join(',')}`);
    }
    return topology;
  }

  private backfillLegacyTopology(db: DatabaseSyncInstance, topology: LegacyTopology): void {
    const compositionInsert = db.prepare(
      `INSERT INTO composition_revision
         (revision_id, session_id, composition_logical_id, source_composition_id,
          source_digest, snapshot_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const row of topology.compositions) {
      const sessionId = String(row['session_id']);
      const sourceId = String(row['composition_id']);
      const snapshot = stableJson(row);
      const recordedDigest = nullableString(row['source_digest']);
      compositionInsert.run(
        migrationRevisionId('composition', sessionId, sourceId),
        sessionId,
        sourceId,
        sourceId,
        recordedDigest && SHA256.test(recordedDigest) ? recordedDigest : sha256(snapshot),
        snapshot,
        String(row['resolved_at']),
      );
    }
    const bindingInsert = db.prepare(
      `INSERT INTO binding_revision
         (revision_id, session_id, binding_logical_id, source_binding_id,
          composition_revision_id, authority_contract_json, output_contract, snapshot_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const row of topology.bindings) {
      const sessionId = String(row['session_id']);
      const sourceId = String(row['binding_id']);
      bindingInsert.run(
        migrationRevisionId('binding', sessionId, sourceId),
        sessionId,
        sourceId,
        sourceId,
        migrationRevisionId('composition', sessionId, String(row['composition_id'])),
        stableJson({
          authorityMode: row['authority_mode'],
          decisionScopes: parseLegacyJson(row['decision_scopes_json']),
          nonAuthority: parseLegacyJson(row['non_authority_json']),
        }),
        String(row['output_contract']),
        stableJson(row),
        String(
          topology.compositions.find(
            composition => String(composition['composition_id']) === String(row['composition_id']),
          )?.['resolved_at'] ?? this.now(),
        ),
      );
    }
    const assignmentInsert = db.prepare(
      `INSERT INTO assignment_revision
         (revision_id, session_id, assignment_logical_id, source_assignment_id,
          binding_revision_id, run_id, worker_ref, output_contract, scope_json, status,
          snapshot_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const row of topology.assignments) {
      const sessionId = String(row['session_id']);
      const sourceId = String(row['assignment_id']);
      assignmentInsert.run(
        migrationRevisionId('assignment', sessionId, sourceId),
        sessionId,
        sourceId,
        sourceId,
        migrationRevisionId('binding', sessionId, String(row['binding_id'])),
        String(row['run_id']),
        String(row['worker_ref']),
        String(row['output_contract']),
        stableJson({
          readRefs: parseLegacyJson(row['read_refs_json']),
          writeScope: parseLegacyJson(row['write_scope_json']),
          resourceClaimRefs: parseLegacyJson(row['resource_claim_refs_json']),
        }),
        String(row['status']),
        stableJson(row),
        String(row['updated_at']),
      );
    }
    const claimInsert = db.prepare(
      `INSERT INTO ownership_claim_event
         (claim_event_id, session_id, claim_logical_id, source_claim_id,
          assignment_revision_id, scope_kind, scope_ref, mode, transition, snapshot_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const row of topology.claims) {
      const sessionId = String(row['session_id']);
      const sourceId = String(row['claim_id']);
      claimInsert.run(
        migrationRevisionId('claim-event', sessionId, sourceId),
        sessionId,
        sourceId,
        sourceId,
        migrationRevisionId('assignment', sessionId, String(row['assignment_id'])),
        String(row['scope_kind']),
        String(row['scope_ref']),
        String(row['mode']),
        legacyClaimTransition(String(row['state']))!,
        stableJson(row),
        String(row['updated_at']),
      );
    }
  }

  private backfillLegacyManagedDocuments(
    db: DatabaseSyncInstance,
    sessions: readonly Record<string, unknown>[],
  ): void {
    const sessionIds = new Set(sessions.map(row => String(row['session_id'])));
    const sliceBySession = new Map(
      sessions.map(row => [
        String(row['session_id']),
        nullableString(row['active_slice_ref']) ??
          `migration:unresolved:${String(row['session_id'])}`,
      ]),
    );
    const carrierTables = [
      { kind: 'run', id: 'run_id' },
      { kind: 'trace_event', id: 'trace_id' },
      { kind: 'manifest_snapshot', id: 'manifest_snapshot_id' },
      { kind: 'decision_record', id: 'decision_id' },
      { kind: 'session_event', id: 'event_id' },
      { kind: 'composition_snapshot', id: 'composition_id' },
      { kind: 'agent_binding', id: 'binding_id' },
      { kind: 'assignment', id: 'assignment_id' },
      { kind: 'ownership_claim', id: 'claim_id' },
    ] as const;
    const carrierRows: readonly LegacyDocumentCarrier[] = carrierTables.flatMap(carrier =>
      (
        db
          .prepare(`SELECT * FROM ${carrier.kind} ORDER BY session_id, ${carrier.id}`)
          .all() as Array<Record<string, unknown>>
      ).map(row => ({
        kind: carrier.kind,
        sourceId: String(row[carrier.id]),
        sessionId: String(row['session_id']),
        row,
      })),
    );
    const registrations = carrierRows.filter(
      carrier =>
        carrier.kind === 'trace_event' && carrier.row['type'] === 'logical_document_registered',
    );
    const expectedDocumentIds = PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.map(
      identity => identity.documentId,
    );
    for (const sessionId of sessionIds) {
      const sessionRegistrations = registrations.filter(value => value.sessionId === sessionId);
      if (sessionRegistrations.length === 0) continue;
      if (sessionRegistrations.length !== PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.length) {
        throw new Error('migration_phase0r_logical_document_cardinality_mismatch');
      }
      if (
        !sameSortedNames(
          sessionRegistrations.map(value => value.sourceId),
          expectedDocumentIds,
        )
      ) {
        throw new Error('migration_phase0r_logical_document_identity_mismatch');
      }
    }
    if (registrations.some(registration => !sessionIds.has(registration.sessionId))) {
      throw new Error('legacy_document_dangling_session');
    }
    const insertDocument = db.prepare(
      `INSERT INTO managed_document
         (session_id, document_id, slice_ref, role, media_type, owner_binding_ref,
          output_contract_ref, classification, durability, status, current_revision_id,
          accepted_revision_id, projection_state, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'application/json', 'migration:schema-3',
               'legacy:metadata-only', 'restricted', 'canonical', 'materialized', ?, NULL, 'stale', ?, ?)`,
    );
    const insertRevision = db.prepare(
      `INSERT INTO managed_document_revision
         (revision_id, session_id, document_id, ordinal, content_mode, source_ref,
          content_digest, evidence_refs_json, correlation_id, causation_id, created_at)
       VALUES (?, ?, ?, 1, 'metadata_only', ?, ?, ?, ?, 'root', ?)`,
    );
    const insertLink = db.prepare(
      `INSERT INTO managed_document_link
         (link_id, from_revision_id, relation, target_kind, target_ref, created_at)
       VALUES (?, ?, 'evidence', 'schema_3_record', ?, ?)`,
    );
    const mappedCarrierKeys = new Set<string>();
    for (const registration of registrations) {
      const { row, sessionId, sourceId: documentId } = registration;
      const identity = phase0rDocumentIdentity(documentId);
      const registrationDetail = objectRecord(parseLegacyJson(row['detail_json']));
      const carrierRefs = phase0rCarrierRefs(registrationDetail?.['carrierRefs']);
      const recordedContentDigest = registrationDetail?.['recordedContentDigest'];
      if (!identity || !registrationDetail || !carrierRefs) {
        throw new Error('migration_phase0r_logical_document_registration_invalid');
      }
      if (
        registrationDetail['documentId'] !== documentId ||
        registrationDetail['role'] !== identity.role ||
        registrationDetail['schemaVersion'] !== 3 ||
        registrationDetail['canonicalCarrier'] !== 'trace_event' ||
        registrationDetail['projectionStatus'] !== 'projection_pending_schema_migration' ||
        row['status'] !== 'projection_pending_schema_migration' ||
        typeof recordedContentDigest !== 'string' ||
        !SHA256.test(recordedContentDigest)
      ) {
        throw new Error('migration_phase0r_logical_document_registration_invalid');
      }
      if (
        carrierRefs.length !== identity.schema3CarrierKinds.length ||
        new Set(carrierRefs.map(carrier => carrier.kind)).size !== carrierRefs.length ||
        new Set(carrierRefs.map(carrier => `${carrier.kind}:${carrier.ref}`)).size !==
          carrierRefs.length ||
        !sameSortedNames(
          carrierRefs.map(carrier => carrier.kind),
          identity.schema3CarrierKinds,
        )
      ) {
        throw new Error('migration_phase0r_logical_document_carrier_mapping_mismatch');
      }
      const relatedCarriers = carrierRefs.map(carrierRef => {
        const matches = carrierRows.filter(
          carrier =>
            carrier.kind === carrierRef.kind &&
            carrier.sourceId === carrierRef.ref &&
            carrier.sessionId === sessionId &&
            carrier.row['type'] !== 'logical_document_registered',
        );
        if (matches.length !== 1) {
          throw new Error('migration_phase0r_logical_document_carrier_missing_or_ambiguous');
        }
        const carrierKey = `${sessionId}:${carrierRef.kind}:${carrierRef.ref}`;
        if (mappedCarrierKeys.has(carrierKey)) {
          throw new Error('migration_phase0r_logical_document_carrier_reused');
        }
        mappedCarrierKeys.add(carrierKey);
        return matches[0]!;
      });
      const evidenceRefs = [
        `schema3:trace_event:${documentId}`,
        ...relatedCarriers.map(carrier => `schema3:${carrier.kind}:${carrier.sourceId}`),
      ].sort();
      const sourceRef = `schema3:trace_event:${documentId}`;
      const revisionId = migrationRevisionId('document', sessionId, documentId);
      const createdAt = legacyCreatedAt(row);
      insertDocument.run(
        sessionId,
        documentId,
        sliceBySession.get(sessionId)!,
        identity.role,
        revisionId,
        createdAt,
        createdAt,
      );
      insertRevision.run(
        revisionId,
        sessionId,
        documentId,
        sourceRef,
        recordedContentDigest,
        JSON.stringify(evidenceRefs),
        `migration:${documentId}`,
        createdAt,
      );
      for (const evidenceRef of evidenceRefs) {
        insertLink.run(
          migrationRevisionId('document-link', sessionId, `${documentId}:${evidenceRef}`),
          revisionId,
          evidenceRef,
          createdAt,
        );
      }
    }
  }

  private verifyLegacyBackfillCounts(
    db: DatabaseSyncInstance,
    topology: LegacyTopology,
    sessionCount: number,
    legacyEventCount: number,
  ): void {
    const registrationCount = Number(
      (
        db
          .prepare(
            `SELECT COUNT(*) AS count
               FROM trace_event
              WHERE type = 'logical_document_registered'`,
          )
          .get() as { count: number }
      ).count,
    );
    const expected = [
      ['runtime_ledger_session', sessionCount],
      ['projection_cursor', sessionCount],
      ['work_history_event', legacyEventCount + sessionCount],
      ['composition_revision', topology.compositions.length],
      ['binding_revision', topology.bindings.length],
      ['assignment_revision', topology.assignments.length],
      ['ownership_claim_event', topology.claims.length],
      ['managed_document', registrationCount],
      ['managed_document_revision', registrationCount],
      ['managed_document_payload', 0],
    ] as const;
    for (const [table, count] of expected) {
      const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number };
      if (Number(row.count) !== count) throw new Error(`migration_${table}_count_mismatch`);
    }
    const badDocumentHeads = db
      .prepare(
        `SELECT document_id
           FROM managed_document d
          WHERE current_revision_id IS NULL
             OR NOT EXISTS (
               SELECT 1 FROM managed_document_revision r
                WHERE r.revision_id = d.current_revision_id
                  AND r.session_id = d.session_id
                  AND r.document_id = d.document_id
             )`,
      )
      .all();
    if (badDocumentHeads.length > 0) throw new Error('migration_managed_document_head_mismatch');
  }

  private async mutate(
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
    operation: (db: DatabaseSyncInstance) => RuntimeLedgerOperationReceipt,
  ): Promise<RuntimeLedgerOperationReceipt> {
    const createdAt = this.now();
    try {
      mutationIdentity(command);
      const db = this.requireDatabase();
      db.exec('BEGIN IMMEDIATE');
      const existing = db
        .prepare('SELECT * FROM operation_receipt WHERE operation_id = ?')
        .get(command.operationId) as OperationReceiptRow | undefined;
      if (existing) {
        db.exec('ROLLBACK');
        if (
          existing.request_digest === command.requestDigest &&
          existing.operation_kind === operationKind &&
          existing.session_id === command.sessionId
        ) {
          const original = rowToReceipt(existing);
          return { ...original, outcome: 'idempotent_replay', originalOutcome: existing.outcome };
        }
        return {
          operationId: command.operationId,
          requestDigest: command.requestDigest,
          operationKind,
          sessionId: command.sessionId,
          outcome: 'operation_conflict',
          durable: true,
          refs: {},
          failureCode: 'operation_id_reused_with_different_request',
          createdAt,
        };
      }
      const receipt = operation(db);
      this.input.failpoint?.('operation:before_commit');
      db.exec('COMMIT');
      try {
        this.input.failpoint?.('operation:after_commit');
      } catch {
        return {
          ...receipt,
          outcome: 'outcome_unknown',
          durable: false,
          failureCode: 'commit_outcome_requires_lookup',
        };
      }
      return receipt;
    } catch (error) {
      try {
        this.db?.exec('ROLLBACK');
      } catch {
        /* no open transaction */
      }
      return {
        operationId: command.operationId,
        requestDigest: command.requestDigest,
        operationKind,
        sessionId: command.sessionId,
        outcome: isBusy(error) ? 'busy' : 'failed',
        durable: false,
        refs: {},
        failureCode: sqliteFailureCode(error),
        createdAt,
      };
    }
  }

  private requireExpectedSession(
    db: DatabaseSyncInstance,
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
  ): RuntimeLedgerSessionRow | RuntimeLedgerOperationReceipt {
    const session = this.session(db, command.sessionId);
    if (!session) return this.rejected(db, command, operationKind, 'unknown_session');
    if (session.revision !== command.expectedSessionRevision) {
      return this.revisionConflict(db, command, operationKind);
    }
    return session;
  }

  private rejected(
    db: DatabaseSyncInstance,
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
    failureCode: string,
  ): RuntimeLedgerOperationReceipt {
    return this.insertReceipt(
      db,
      command,
      operationKind,
      'rejected',
      undefined,
      undefined,
      {},
      failureCode,
    );
  }

  private revisionConflict(
    db: DatabaseSyncInstance,
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
  ): RuntimeLedgerOperationReceipt {
    return this.insertReceipt(
      db,
      command,
      operationKind,
      'revision_conflict',
      undefined,
      undefined,
      {},
      'expected_session_revision_mismatch',
    );
  }

  private commitReceipt(
    db: DatabaseSyncInstance,
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
    sessionRevision: number,
    eventOffset: number | undefined,
    refs: Readonly<Record<string, string>>,
  ): RuntimeLedgerOperationReceipt {
    return this.insertReceipt(
      db,
      command,
      operationKind,
      'committed',
      sessionRevision,
      eventOffset,
      refs,
    );
  }

  private insertReceipt(
    db: DatabaseSyncInstance,
    command: RuntimeLedgerMutationIdentity,
    operationKind: string,
    outcome: OperationReceiptRow['outcome'],
    sessionRevision: number | undefined,
    eventOffset: number | undefined,
    refs: Readonly<Record<string, string>>,
    failureCode?: string,
  ): RuntimeLedgerOperationReceipt {
    const createdAt = this.now();
    db.prepare(
      `INSERT INTO operation_receipt
         (operation_id, request_digest, operation_kind, session_id, outcome, session_revision,
          event_offset, refs_json, failure_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      command.operationId,
      command.requestDigest,
      operationKind,
      command.sessionId,
      outcome,
      sessionRevision ?? null,
      eventOffset ?? null,
      JSON.stringify(refs),
      failureCode ?? null,
      createdAt,
    );
    return {
      operationId: command.operationId,
      requestDigest: command.requestDigest,
      operationKind,
      sessionId: command.sessionId,
      outcome,
      durable: true,
      sessionRevision,
      eventOffset,
      refs,
      failureCode,
      createdAt,
    };
  }

  private session(
    db: DatabaseSyncInstance,
    sessionId: string,
  ): RuntimeLedgerSessionRow | undefined {
    return db
      .prepare(
        `SELECT session_id, revision, active_slice_ref, recovery_epoch
           FROM runtime_ledger_session WHERE session_id = ?`,
      )
      .get(sessionId) as RuntimeLedgerSessionRow | undefined;
  }

  private lastEventOffset(db: DatabaseSyncInstance, sessionId: string): number {
    return Number(
      (
        db
          .prepare(
            'SELECT COALESCE(MAX(event_offset), 0) AS value FROM work_history_event WHERE session_id = ?',
          )
          .get(sessionId) as { value: number }
      ).value,
    );
  }

  private cursorHasPublishedGeneration(cursor: Record<string, unknown>): boolean {
    return (
      typeof cursor['generation_id'] === 'string' &&
      cursor['generation_id'].length > 0 &&
      typeof cursor['manifest_digest'] === 'string' &&
      SHA256.test(cursor['manifest_digest']) &&
      typeof cursor['generation_digest'] === 'string' &&
      SHA256.test(cursor['generation_digest']) &&
      typeof cursor['pointer_digest'] === 'string' &&
      SHA256.test(cursor['pointer_digest'])
    );
  }

  private markProjectionStale(
    db: DatabaseSyncInstance,
    sessionId: string,
    sessionRevision: number,
    eventOffset: number,
    updatedAt: string,
  ): void {
    db.prepare(
      `INSERT INTO projection_cursor
         (session_id, projection_name, session_revision, event_offset, state, updated_at)
       VALUES (?, 'work_history', ?, ?, 'stale', ?)
       ON CONFLICT(session_id, projection_name) DO UPDATE SET
         session_revision = excluded.session_revision,
         event_offset = excluded.event_offset,
         state = 'stale',
         last_error = NULL,
         updated_at = excluded.updated_at`,
    ).run(sessionId, sessionRevision, eventOffset, updatedAt);
  }

  private verifyCheckpointResource(resource: WorkCheckpointResourceSnapshot): string | undefined {
    if (resource.recovery !== 'restorable') return undefined;
    const artifactDigest = resource.artifactRef?.startsWith('sha256:')
      ? resource.artifactRef.slice(7)
      : '';
    if (!SHA256.test(artifactDigest) || artifactDigest !== resource.contentDigest) {
      return 'checkpoint_artifact_digest_mismatch';
    }
    if (!this.readCheckpointArtifact(resource)) return 'checkpoint_artifact_missing_or_corrupt';
    return undefined;
  }

  private currentActiveOwnershipClaims(
    db: DatabaseSyncInstance,
    sessionId: string,
  ): readonly CurrentOwnershipClaimRow[] {
    return db
      .prepare(
        `SELECT current.claim_event_id, current.claim_logical_id,
                current.assignment_revision_id, current.scope_kind, current.scope_ref,
                current.transition
           FROM ownership_claim_event current
          WHERE current.session_id = ?
            AND current.transition IN ('acquired', 'transferred')
            AND NOT EXISTS (
              SELECT 1
                FROM ownership_claim_event later
               WHERE later.session_id = current.session_id
                 AND later.claim_logical_id = current.claim_logical_id
                 AND (
                   later.created_at > current.created_at OR
                   (later.created_at = current.created_at AND
                    later.claim_event_id > current.claim_event_id)
                 )
            )
          ORDER BY current.scope_ref, current.claim_logical_id, current.claim_event_id`,
      )
      .all(sessionId) as unknown as CurrentOwnershipClaimRow[];
  }

  private verifyCheckpointClaimSelection(
    db: DatabaseSyncInstance,
    sessionId: string,
    resources: readonly WorkCheckpointResourceSnapshot[],
    selectedRefs: readonly string[],
    prefix: 'checkpoint' | 'pre_dispatch',
  ): string | undefined {
    const activeClaims = this.currentActiveOwnershipClaims(db, sessionId);
    for (let leftIndex = 0; leftIndex < activeClaims.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < activeClaims.length; rightIndex += 1) {
        if (scopeRefsOverlap(activeClaims[leftIndex]!, activeClaims[rightIndex]!)) {
          return `${prefix}_active_claim_overlap`;
        }
      }
    }
    const selectedClaims = new Map<string, CurrentOwnershipClaimRow>();
    for (const selectedRef of selectedRefs) {
      const matches = activeClaims.filter(
        claim => claim.claim_event_id === selectedRef || claim.claim_logical_id === selectedRef,
      );
      if (matches.length === 0) return `${prefix}_selected_claim_ref_missing_or_inactive`;
      if (matches.length > 1) return `${prefix}_selected_claim_ref_ambiguous`;
      selectedClaims.set(matches[0]!.claim_event_id, matches[0]!);
    }
    const omittedOverlappingClaim = activeClaims.some(
      claim =>
        !selectedClaims.has(claim.claim_event_id) &&
        resources.some(resource =>
          scopeRefsOverlap(claim, { scope_kind: 'path', scope_ref: resource.resourceRef }),
        ),
    );
    if (omittedOverlappingClaim) return `${prefix}_active_claim_omitted`;
    for (const resource of resources) {
      const selectedForResource = activeClaims.filter(
        claim =>
          claim.claim_event_id === resource.ownershipClaimRef ||
          claim.claim_logical_id === resource.ownershipClaimRef,
      );
      if (
        selectedForResource.length !== 1 ||
        !claimCoversResource(selectedForResource[0]!, resource.resourceRef)
      ) {
        return `${prefix}_resource_claim_not_active`;
      }
    }
    return undefined;
  }

  private verifyAcceptedPreDispatchFacts(
    db: DatabaseSyncInstance,
    command: CommitAcceptedPreDispatchCheckpointCommand,
  ): string | undefined {
    try {
      text(command.facts.candidateEnvelopeRef, 'candidate_envelope_ref');
      text(command.facts.effectiveEnvelopeRef, 'effective_envelope_ref');
      text(command.facts.compositionRevisionRef, 'composition_revision_ref');
      validatedUniqueRefs(command.facts.ownerDecisionRefs, 'owner_decision_ref');
      const bindingRefs = validatedUniqueRefs(
        command.facts.bindingRevisionRefs,
        'binding_revision_ref',
      );
      const assignmentRefs = validatedUniqueRefs(
        command.facts.assignmentRevisionRefs,
        'assignment_revision_ref',
      );
      const claimRefs = validatedUniqueRefs(
        command.facts.ownershipClaimEventRefs,
        'ownership_claim_event_ref',
      );
      validatedUniqueRefs(command.facts.evidenceRequirementRefs, 'evidence_requirement_ref');
      validatedUniqueRefs(command.facts.humanGateRefs, 'human_gate_ref');
      const requestedEffects = validatedUniqueRefs(
        command.facts.requestedEffectRefs,
        'requested_effect_ref',
      );
      const allowedEffects = validatedUniqueRefs(
        command.facts.allowedEffectRefs,
        'allowed_effect_ref',
      );
      validatedUniqueRefs(command.facts.degradedOutcomeRefs, 'degraded_outcome_ref');
      validatedUniqueRefs(command.facts.unresolvedOutcomeRefs, 'unresolved_outcome_ref');
      if (bindingRefs.length === 0 || assignmentRefs.length === 0 || claimRefs.length === 0) {
        return 'pre_dispatch_required_fact_set_is_empty';
      }
      if (allowedEffects.some(ref => !requestedEffects.includes(ref))) {
        return 'pre_dispatch_allowed_effect_not_requested';
      }
      const checkpointEffects = [...command.checkpoint.externalEffectRefs].sort();
      if (stableJson(checkpointEffects) !== stableJson([...allowedEffects].sort())) {
        return 'pre_dispatch_checkpoint_effects_mismatch';
      }
      const claimSelectionFailure = this.verifyCheckpointClaimSelection(
        db,
        command.sessionId,
        command.checkpoint.resourceSnapshots,
        claimRefs,
        'pre_dispatch',
      );
      if (claimSelectionFailure) return claimSelectionFailure;
      if (
        !this.referencesBelongToSession(
          db,
          'composition_revision',
          'revision_id',
          [command.facts.compositionRevisionRef],
          command.sessionId,
        ) ||
        !this.referencesBelongToSession(
          db,
          'binding_revision',
          'revision_id',
          bindingRefs,
          command.sessionId,
        ) ||
        !this.referencesBelongToSession(
          db,
          'assignment_revision',
          'revision_id',
          assignmentRefs,
          command.sessionId,
        ) ||
        !this.referencesBelongToSession(
          db,
          'ownership_claim_event',
          'claim_event_id',
          claimRefs,
          command.sessionId,
        )
      ) {
        return 'pre_dispatch_fact_ref_missing_or_cross_session';
      }
      const claims = db
        .prepare(
          `SELECT claim_event_id, claim_logical_id, assignment_revision_id,
                  scope_ref, mode, transition
             FROM ownership_claim_event
            WHERE session_id = ? AND claim_event_id IN (${claimRefs.map(() => '?').join(', ')})`,
        )
        .all(command.sessionId, ...claimRefs) as Array<{
        claim_event_id: string;
        claim_logical_id: string;
        assignment_revision_id: string;
        scope_ref: string;
        mode: string;
        transition: string;
      }>;
      const bindings = db
        .prepare(
          `SELECT revision_id, composition_revision_id
             FROM binding_revision
            WHERE session_id = ? AND revision_id IN (${bindingRefs.map(() => '?').join(', ')})`,
        )
        .all(command.sessionId, ...bindingRefs) as Array<{
        revision_id: string;
        composition_revision_id: string;
      }>;
      const assignments = db
        .prepare(
          `SELECT revision_id, binding_revision_id, assignment_logical_id,
                  source_assignment_id, run_id
             FROM assignment_revision
            WHERE session_id = ? AND revision_id IN (${assignmentRefs.map(() => '?').join(', ')})`,
        )
        .all(command.sessionId, ...assignmentRefs) as Array<{
        revision_id: string;
        binding_revision_id: string;
        assignment_logical_id: string;
        source_assignment_id: string;
        run_id: string;
      }>;
      const bindingRefSet = new Set(bindingRefs);
      const assignmentRefSet = new Set(assignmentRefs);
      if (
        bindings.some(
          binding => binding.composition_revision_id !== command.facts.compositionRevisionRef,
        ) ||
        assignments.some(assignment => !bindingRefSet.has(assignment.binding_revision_id)) ||
        claims.some(claim => !assignmentRefSet.has(claim.assignment_revision_id)) ||
        !assignments.some(
          assignment =>
            (assignment.assignment_logical_id === command.assignmentId ||
              assignment.source_assignment_id === command.assignmentId) &&
            assignment.run_id === command.runId,
        )
      ) {
        return 'pre_dispatch_fact_graph_is_not_closed';
      }
      const acceptedClaimRefs = new Set(
        claims
          .filter(claim => claim.transition === 'acquired' || claim.transition === 'transferred')
          .flatMap(claim => [claim.claim_event_id, claim.claim_logical_id]),
      );
      if (
        command.checkpoint.resourceSnapshots.some(
          resource => !acceptedClaimRefs.has(resource.ownershipClaimRef),
        )
      ) {
        return 'pre_dispatch_resource_claim_not_active';
      }
      return undefined;
    } catch (error) {
      return error instanceof Error ? error.message : 'invalid_pre_dispatch_fact_set';
    }
  }

  private referencesBelongToSession(
    db: DatabaseSyncInstance,
    table: string,
    idColumn: string,
    refs: readonly string[],
    sessionId: string,
  ): boolean {
    if (refs.length === 0) return true;
    const row = db
      .prepare(
        `SELECT COUNT(*) AS count FROM ${table}
          WHERE session_id = ? AND ${idColumn} IN (${refs.map(() => '?').join(', ')})`,
      )
      .get(sessionId, ...refs) as { count: number };
    return Number(row.count) === refs.length;
  }

  private insertCheckpointRows(db: DatabaseSyncInstance, checkpoint: WorkCheckpointSnapshot): void {
    db.prepare(
      `INSERT INTO work_checkpoint
         (checkpoint_id, checkpoint_kind, session_id, slice_ref, run_id, recovery_epoch,
          canonical_event_offset, session_sequence, session_revision, projection_revision,
          state_digest, source_revision_ref, validation_refs_json, decision_refs_json,
          external_refs_json, continuation_ref, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      checkpoint.checkpointId,
      checkpoint.checkpointKind,
      checkpoint.sessionRef,
      checkpoint.sliceRef,
      checkpoint.runRef,
      checkpoint.recoveryEpoch,
      checkpoint.canonicalEventOffset,
      checkpoint.sessionSequence,
      checkpoint.sessionRevision,
      checkpoint.projectionRevision,
      checkpoint.stateDigest,
      checkpoint.sourceRevisionRef ?? null,
      JSON.stringify(checkpoint.validationRefs),
      JSON.stringify(checkpoint.decisionRefs),
      JSON.stringify(checkpoint.externalEffectRefs),
      checkpoint.continuationRef,
      checkpoint.createdAt,
      checkpoint.createdBy,
    );
    const resourceInsert = db.prepare(
      `INSERT INTO work_checkpoint_resource
         (checkpoint_id, resource_ref, ownership_claim_ref, content_digest, artifact_ref, recovery)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const resource of checkpoint.resourceSnapshots) {
      if (resource.recovery === 'restorable') {
        const artifactBytes = this.readCheckpointArtifact(resource);
        if (!artifactBytes) throw new Error('checkpoint_artifact_changed_inside_transaction');
        db.prepare(
          `INSERT OR IGNORE INTO immutable_artifact
             (content_digest, relative_path, byte_length, media_type, classification, created_at)
           VALUES (?, ?, ?, 'application/octet-stream', 'internal', ?)`,
        ).run(
          resource.contentDigest,
          `objects/sha256/${resource.contentDigest}`,
          artifactBytes.byteLength,
          checkpoint.createdAt,
        );
      }
      resourceInsert.run(
        checkpoint.checkpointId,
        resource.resourceRef,
        resource.ownershipClaimRef,
        resource.contentDigest,
        resource.artifactRef ?? null,
        resource.recovery,
      );
    }
  }

  private readCheckpointArtifact(resource: WorkCheckpointResourceSnapshot): Uint8Array | null {
    if (this.input.dbPath === ':memory:') return null;
    const memoryRoot = dirname(this.input.dbPath);
    const objectsRoot = join(memoryRoot, 'objects');
    const algorithmRoot = join(objectsRoot, 'sha256');
    const target = join(algorithmRoot, resource.contentDigest);
    try {
      if (
        [memoryRoot, objectsRoot, algorithmRoot, target].some(
          path => !existsSync(path) || lstatSync(path).isSymbolicLink(),
        ) ||
        !lstatSync(target).isFile()
      ) {
        return null;
      }
      const bytes = readFileSync(target);
      return sha256(bytes) === resource.contentDigest ? bytes : null;
    } catch {
      return null;
    }
  }

  private checkpointSnapshot(
    db: DatabaseSyncInstance,
    row: Record<string, unknown>,
  ): WorkCheckpointSnapshot {
    const resources = db
      .prepare(
        'SELECT * FROM work_checkpoint_resource WHERE checkpoint_id = ? ORDER BY resource_ref',
      )
      .all(String(row['checkpoint_id'])) as Array<Record<string, unknown>>;
    return WorkCheckpoint.rehydrate({
      checkpointId: String(row['checkpoint_id']),
      checkpointKind: row['checkpoint_kind'] as WorkCheckpointSnapshot['checkpointKind'],
      sessionRef: String(row['session_id']),
      sliceRef: String(row['slice_ref']),
      runRef: String(row['run_id']),
      recoveryEpoch: Number(row['recovery_epoch']),
      canonicalEventOffset: Number(row['canonical_event_offset']),
      sessionSequence: Number(row['session_sequence']),
      sessionRevision: Number(row['session_revision']),
      projectionRevision: Number(row['projection_revision']),
      stateDigest: String(row['state_digest']),
      sourceRevisionRef:
        row['source_revision_ref'] == null ? undefined : String(row['source_revision_ref']),
      resourceSnapshots: resources.map(resource => ({
        resourceRef: String(resource['resource_ref']),
        ownershipClaimRef: String(resource['ownership_claim_ref']),
        contentDigest: String(resource['content_digest']),
        artifactRef:
          resource['artifact_ref'] == null ? undefined : String(resource['artifact_ref']),
        recovery: resource['recovery'] as WorkCheckpointResourceSnapshot['recovery'],
      })),
      validationRefs: parseStringArray(String(row['validation_refs_json'])),
      decisionRefs: parseStringArray(String(row['decision_refs_json'])),
      externalEffectRefs: parseStringArray(String(row['external_refs_json'])),
      continuationRef: String(row['continuation_ref']),
      createdAt: String(row['created_at']),
      createdBy: String(row['created_by']),
    }).toSnapshot();
  }

  private projectionState(db: DatabaseSyncInstance): 'fresh' | 'rebuild_required' {
    const row = db
      .prepare(`SELECT COUNT(*) AS count FROM projection_cursor WHERE state != 'fresh'`)
      .get() as { count: number };
    return Number(row.count) === 0 ? 'fresh' : 'rebuild_required';
  }

  private requireDatabase(): DatabaseSyncInstance {
    if (!this.db) throw new Error('runtime_ledger_not_initialized');
    return this.db;
  }

  private now(): string {
    return this.input.now?.() ?? new Date().toISOString();
  }
}

export function createSqliteWorkHistoryLedger(
  input: CreateSqliteWorkHistoryLedgerInput,
): SqliteWorkHistoryLedger {
  return new SqliteWorkHistoryLedger(input);
}
