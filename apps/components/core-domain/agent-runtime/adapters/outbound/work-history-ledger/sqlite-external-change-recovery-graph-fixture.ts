import { createHash } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  fsyncSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
  type BigIntStats,
} from 'node:fs';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import type {
  AppendExternalChangeRecoveryGraphCommand,
  ExternalChangeRecoveryGraphPort,
  ExternalChangeRecoveryGraphReadResult,
  ExternalChangeRecoveryGraphWriteReceipt,
  ExternalChangeRecoveryRollbackSelection,
} from '../../../application/ports/outbound/external-change-recovery-graph-port.js';
import type { RuntimeLedgerProjectionSnapshot } from '../../../application/ports/outbound/runtime-ledger-session-port.js';
import {
  validateExternalChangeRecoveryGraph,
  type ExternalChangeRecoveryArtifactRef,
  type ExternalChangeRecoveryGraphSnapshot,
} from '../../../domain/work-history/external-change-recovery-graph.js';
import {
  inspectRuntimeLedgerSchema,
  runtimeLedgerSchemaMatchesExpectedShape,
  runtimeLedgerSchemaShapeDigest,
} from './sqlite-runtime-ledger-inspector.js';
import {
  RUNTIME_LEDGER_MIGRATION_ID,
  RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT,
  RUNTIME_LEDGER_V4_DDL,
  SCHEMA_3_COMPATIBILITY_DDL,
} from './runtime-ledger-schema.js';
import {
  RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_INDEXES,
  RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_TABLES,
  RUNTIME_LEDGER_SCHEMA_5_FIXTURE_DIGEST_INPUT,
  RUNTIME_LEDGER_SCHEMA_5_FIXTURE_MIGRATION_ID,
  RUNTIME_LEDGER_V5_FIXTURE_DDL,
  RUNTIME_LEDGER_V5_FIXTURE_STATE_DDL,
} from './runtime-ledger-schema-v5-fixture.js';
import { FIXTURE_POSIX_DIR_FD_HELPER_SOURCE } from './fixture-posix-dir-fd-helper.js';

const require = createRequire(import.meta.url);
const SHA256 = /^[a-f0-9]{64}$/;
const MIGRATION_OPERATION_ID = 'migration:schema-4-to-5-fixture';
const POSIX_DIR_FD_INTERPRETER = '/usr/bin/python3';

interface SqliteModule {
  readonly DatabaseSync: new (
    path: string,
    options?: { readonly readOnly?: boolean },
  ) => DatabaseSyncInstance;
}

export type RuntimeLedgerSchemaV5FixtureFailpoint =
  | 'fixture_v5:before_recheck'
  | 'fixture_v5:before_writable_bind'
  | 'fixture_v5:before_publish'
  | 'fixture_v5:after_lease'
  | 'fixture_v5:after_recheck'
  | 'fixture_v5:before_schema'
  | 'fixture_v5:after_schema'
  | 'fixture_v5:after_state'
  | 'fixture_v5:before_commit'
  | 'fixture_v5:after_commit'
  | 'recovery_graph:after_graph'
  | 'recovery_graph:after_checkpoints'
  | 'recovery_graph:after_assignments'
  | 'recovery_graph:after_receipts'
  | 'recovery_graph:after_artifacts'
  | 'recovery_graph:after_evidence'
  | 'recovery_graph:after_session_revision'
  | 'recovery_graph:after_operation_receipt'
  | 'recovery_graph:before_commit'
  | 'recovery_graph:after_commit'
  | 'recovery_graph:before_writable_bind'
  | 'recovery_graph:before_publish';

export interface CreateSqliteExternalChangeRecoveryGraphFixtureInput {
  readonly dbPath: string;
  readonly fixtureRoot: string;
  readonly busyTimeoutMs?: number;
  readonly now?: () => string;
  readonly failpoint?: (point: RuntimeLedgerSchemaV5FixtureFailpoint) => void;
  readonly isPosixDirFdHelperAvailable?: () => boolean;
  readonly publicationTestSiblingSwapName?: string;
  readonly cleanupTestSiblingSwapName?: string;
}

export type RuntimeLedgerSchemaV5FixtureInspection =
  | { readonly kind: 'supported_schema_4_fixture_source' }
  | { readonly kind: 'supported_schema_5_fixture' }
  | { readonly kind: 'unsupported_fixture_source'; readonly reason: string }
  | { readonly kind: 'contradictory_schema_5_fixture'; readonly reason: string }
  | { readonly kind: 'inspection_failed'; readonly reason: string };

export type RuntimeLedgerSchemaV5FixtureInitializationResult =
  | {
      readonly status: 'ready';
      readonly schemaVersion: 5;
      readonly migratedFrom?: 4;
      readonly fixtureOnly: true;
    }
  | {
      readonly status: 'migration_failed' | 'unsupported_source' | 'fixture_guard_rejected';
      readonly fixtureOnly: true;
      readonly reason: string;
    };

class FixtureRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FixtureRejectedError';
  }
}

function loadSqlite(): SqliteModule {
  return require('node:sqlite') as SqliteModule;
}

function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonicalize(item)]),
    );
  }
  return value;
}

function stableJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function externalChangeRecoveryGraphDigest(
  graph: ExternalChangeRecoveryGraphSnapshot,
): string {
  return sha256(
    stableJson({
      ...graph,
      checkpoints: [...graph.checkpoints].sort((left, right) =>
        left.role.localeCompare(right.role),
      ),
      assignments: graph.assignments
        .map(assignment => ({
          ...assignment,
          contributionRefs: [...assignment.contributionRefs].sort(),
        }))
        .sort((left, right) => left.priorAssignmentRef.localeCompare(right.priorAssignmentRef)),
      receipts: [...graph.receipts].sort((left, right) => left.role.localeCompare(right.role)),
      artifacts: [...graph.artifacts].sort((left, right) =>
        left.artifactRef.localeCompare(right.artifactRef),
      ),
      evidenceTransitions: [...graph.evidenceTransitions].sort((left, right) =>
        left.evidenceRef.localeCompare(right.evidenceRef),
      ),
    }),
  );
}

function names(db: DatabaseSyncInstance, type: 'table' | 'index'): readonly string[] {
  const rows = db
    .prepare(
      type === 'table'
        ? `SELECT name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name`
        : `SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name`,
    )
    .all() as Array<{ name: string }>;
  return rows
    .map(row => row.name)
    .filter(name => !name.startsWith('sqlite_') && !name.startsWith('recall_fts_'));
}

function exactNames(actual: readonly string[], expected: readonly string[]): boolean {
  const left = [...actual].sort();
  const right = [...expected].sort();
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function baseSchemaDigest(): string {
  return sha256(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT);
}

function fixtureSchemaDigest(): string {
  return sha256(RUNTIME_LEDGER_SCHEMA_5_FIXTURE_DIGEST_INPUT);
}

let expectedFixtureShapeDigest: string | undefined;

function fixtureShapeDigest(): string {
  if (expectedFixtureShapeDigest) return expectedFixtureShapeDigest;
  const db = new (loadSqlite().DatabaseSync)(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(SCHEMA_3_COMPATIBILITY_DDL);
    db.exec(RUNTIME_LEDGER_V4_DDL);
    db.exec(RUNTIME_LEDGER_V5_FIXTURE_STATE_DDL);
    db.exec(RUNTIME_LEDGER_V5_FIXTURE_DDL);
    db.exec('DROP TABLE runtime_schema_state_v4;');
    expectedFixtureShapeDigest = runtimeLedgerSchemaShapeDigest(db);
    return expectedFixtureShapeDigest;
  } finally {
    db.close();
  }
}

function isWithin(parent: string, candidate: string): boolean {
  const path = relative(parent, candidate);
  return path === '' || (!path.startsWith(`..${sep}`) && path !== '..');
}

type FixtureGuardResult =
  | {
      readonly kind: 'admitted';
      readonly fixtureRoot: string;
      readonly databasePath: string;
      readonly databaseIdentity?: FixtureFileIdentity;
      readonly fixtureRootIdentity: FixtureFileIdentity;
      readonly databaseParentIdentity: FixtureFileIdentity;
    }
  | { readonly kind: 'rejected'; readonly reason: string };

interface FixtureFileIdentity {
  readonly device: bigint;
  readonly inode: bigint;
}

interface DescriptorBoundDatabase {
  readonly db: DatabaseSyncInstance;
  close(): void;
}

interface StagedWritableDatabase {
  readonly db: DatabaseSyncInstance;
  closeSqlite(): void;
  readonly directoryPath: string;
  readonly databasePath: string;
  readonly parentFd: number;
  readonly stageName: string;
  readonly databaseName: string;
  readonly stageIdentity: FixtureFileIdentity;
  readonly databaseIdentity: FixtureFileIdentity;
  readonly destinationIdentity: FixtureFileIdentity;
  sqliteClosed: boolean;
  parentClosed: boolean;
  publicationStarted: boolean;
  cleanupSafe: boolean;
  cleanupDatabaseIdentity: FixtureFileIdentity;
}

interface PosixEntryReceipt {
  readonly device: string;
  readonly inode: string;
  readonly links: string;
  readonly size: string;
  readonly kind: 'file' | 'directory' | 'symlink' | 'other';
}

interface PosixInspectReceipt {
  readonly parent: PosixEntryReceipt;
  readonly entries: Readonly<Record<string, PosixEntryReceipt | null>>;
}

function receiptIdentity(receipt: PosixEntryReceipt): FixtureFileIdentity {
  return { device: BigInt(receipt.device), inode: BigInt(receipt.inode) };
}

function identityRequest(identity: FixtureFileIdentity): Readonly<Record<string, string>> {
  return { device: String(identity.device), inode: String(identity.inode) };
}

function validRelativeName(name: string): boolean {
  return (
    name !== '' && name !== '.' && name !== '..' && !name.includes('/') && !name.includes('\0')
  );
}

function runPosixDirFdHelper<T>(input: {
  readonly parentFd: number;
  readonly available: (() => boolean) | undefined;
  readonly request: Readonly<Record<string, unknown>>;
}): T {
  if (input.available?.() === false || !['darwin', 'linux'].includes(process.platform)) {
    throw new FixtureRejectedError('fixture_posix_dir_fd_helper_unavailable');
  }
  const result = spawnSync(
    POSIX_DIR_FD_INTERPRETER,
    ['-I', '-c', FIXTURE_POSIX_DIR_FD_HELPER_SOURCE],
    {
      encoding: 'utf8',
      input: `${JSON.stringify({ ...input.request, parentFd: 3 })}\n`,
      maxBuffer: 64 * 1024,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe', input.parentFd],
    },
  );
  if (result.error || result.status !== 0 || typeof result.stdout !== 'string') {
    throw new FixtureRejectedError('fixture_posix_dir_fd_helper_unavailable');
  }
  let receipt: unknown;
  try {
    receipt = JSON.parse(result.stdout.trim());
  } catch {
    throw new FixtureRejectedError('fixture_posix_dir_fd_helper_invalid_receipt');
  }
  if (!receipt || typeof receipt !== 'object' || !('ok' in receipt)) {
    throw new FixtureRejectedError('fixture_posix_dir_fd_helper_invalid_receipt');
  }
  const response = receipt as { readonly ok: boolean; readonly result?: T };
  if (!response.ok || response.result === undefined) {
    throw new FixtureRejectedError('fixture_posix_dir_fd_helper_failed');
  }
  return response.result;
}

function fileIdentity(stat: BigIntStats): FixtureFileIdentity {
  return { device: stat.dev, inode: stat.ino };
}

function sameFileIdentity(
  left: FixtureFileIdentity | undefined,
  right: FixtureFileIdentity | undefined,
): boolean {
  return (
    left !== undefined &&
    right !== undefined &&
    left.device === right.device &&
    left.inode === right.inode
  );
}

function descriptorPath(fd: number): string {
  if (typeof fsConstants.O_NOFOLLOW !== 'number') {
    throw new FixtureRejectedError('fixture_descriptor_binding_unsupported');
  }
  if (process.platform === 'darwin') return `/dev/fd/${fd}`;
  if (process.platform === 'linux') return `/proc/self/fd/${fd}`;
  throw new FixtureRejectedError('fixture_descriptor_binding_unsupported');
}

function openDescriptorBoundDatabase(input: {
  readonly databasePath: string;
  readonly expectedIdentity: FixtureFileIdentity | undefined;
  readonly readOnly: boolean;
  readonly beforeSqliteBind?: () => void;
}): DescriptorBoundDatabase {
  if (!input.expectedIdentity || typeof fsConstants.O_NOFOLLOW !== 'number') {
    throw new FixtureRejectedError('fixture_database_identity_unavailable');
  }
  const flags =
    (input.readOnly ? fsConstants.O_RDONLY : fsConstants.O_RDWR) | fsConstants.O_NOFOLLOW;
  let fd: number | undefined;
  let db: DatabaseSyncInstance | undefined;
  try {
    fd = openSync(input.databasePath, flags);
    const opened = fstatSync(fd, { bigint: true });
    if (opened.nlink !== 1n) {
      throw new FixtureRejectedError('fixture_database_inode_has_multiple_links');
    }
    if (!opened.isFile() || !sameFileIdentity(input.expectedIdentity, fileIdentity(opened))) {
      throw new FixtureRejectedError('fixture_database_identity_mismatch');
    }

    const boundPath = descriptorPath(fd);
    input.beforeSqliteBind?.();
    const resolvedBoundPath = realpathSync(boundPath);
    const sqliteOpenPath = input.readOnly ? `file:${boundPath}?mode=ro&immutable=1` : boundPath;
    db = new (loadSqlite().DatabaseSync)(sqliteOpenPath, { readOnly: input.readOnly });
    const sqliteLocation = db.location();
    if (sqliteLocation === null || ![boundPath, resolvedBoundPath].includes(sqliteLocation)) {
      throw new FixtureRejectedError('fixture_sqlite_descriptor_binding_mismatch');
    }
    const rebound = fstatSync(fd, { bigint: true });
    if (rebound.nlink !== 1n) {
      throw new FixtureRejectedError('fixture_database_inode_has_multiple_links');
    }
    if (!sameFileIdentity(input.expectedIdentity, fileIdentity(rebound))) {
      throw new FixtureRejectedError('fixture_database_identity_mismatch');
    }
    const database = db;
    const descriptor = fd;
    return {
      db: database,
      close(): void {
        try {
          database.close();
        } finally {
          closeSync(descriptor);
        }
      },
    };
  } catch (error) {
    try {
      db?.close();
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
    throw error;
  }
}

function resolveFixtureGuard(
  input: CreateSqliteExternalChangeRecoveryGraphFixtureInput,
): FixtureGuardResult {
  try {
    const fixtureRoot = realpathSync(input.fixtureRoot);
    const temporaryRoot = realpathSync(tmpdir());
    if (!isWithin(temporaryRoot, fixtureRoot)) {
      return { kind: 'rejected', reason: 'fixture_root_is_not_temporary' };
    }

    let databaseEntry: BigIntStats | undefined;
    try {
      databaseEntry = lstatSync(input.dbPath, { bigint: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    if (databaseEntry?.isSymbolicLink()) {
      return { kind: 'rejected', reason: 'database_path_is_symbolic_link' };
    }
    if (databaseEntry && !databaseEntry.isFile()) {
      return { kind: 'rejected', reason: 'database_path_is_not_regular_file' };
    }

    const databaseParent = realpathSync(dirname(input.dbPath));
    const unresolvedDatabasePath = resolve(databaseParent, basename(input.dbPath));
    if (!isWithin(fixtureRoot, unresolvedDatabasePath)) {
      return { kind: 'rejected', reason: 'database_is_outside_fixture_root' };
    }

    const databasePath = databaseEntry ? realpathSync(input.dbPath) : unresolvedDatabasePath;
    if (!isWithin(fixtureRoot, databasePath)) {
      return { kind: 'rejected', reason: 'database_is_outside_fixture_root' };
    }
    const canonicalEntry = databaseEntry ? lstatSync(databasePath, { bigint: true }) : undefined;
    if (canonicalEntry && !canonicalEntry.isFile()) {
      return { kind: 'rejected', reason: 'database_path_is_not_regular_file' };
    }
    if (canonicalEntry && canonicalEntry.nlink !== 1n) {
      return { kind: 'rejected', reason: 'database_inode_has_multiple_links' };
    }
    return {
      kind: 'admitted',
      fixtureRoot,
      databasePath,
      databaseIdentity: canonicalEntry ? fileIdentity(canonicalEntry) : undefined,
      fixtureRootIdentity: fileIdentity(lstatSync(fixtureRoot, { bigint: true })),
      databaseParentIdentity: fileIdentity(lstatSync(databaseParent, { bigint: true })),
    };
  } catch {
    return { kind: 'rejected', reason: 'fixture_path_cannot_be_resolved' };
  }
}

function parseStringArray(value: unknown, field: string): readonly string[] {
  if (typeof value !== 'string') throw new Error(`${field}_is_not_json`);
  const parsed = JSON.parse(value) as unknown;
  if (!Array.isArray(parsed) || !parsed.every(item => typeof item === 'string')) {
    throw new Error(`${field}_is_not_string_array`);
  }
  return parsed;
}

function optionalString(value: unknown): string | undefined {
  return value == null ? undefined : String(value);
}

function inspectSchema5Connection(
  db: DatabaseSyncInstance,
): RuntimeLedgerSchemaV5FixtureInspection {
  const userVersion = Number(
    (db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined)
      ?.user_version ?? 0,
  );
  if (userVersion !== 5) {
    return { kind: 'contradictory_schema_5_fixture', reason: 'pragma_user_version_is_not_5' };
  }
  const columns = (
    db.prepare(`PRAGMA table_info('runtime_schema_state')`).all() as Array<{ name: string }>
  ).map(row => row.name);
  if (
    !exactNames(columns, [
      'applied_at',
      'applied_digest',
      'base_schema_digest',
      'base_schema_version',
      'failure_code',
      'migration_id',
      'migration_status',
      'singleton_id',
      'version',
    ])
  ) {
    return {
      kind: 'contradictory_schema_5_fixture',
      reason: 'schema_5_state_column_fingerprint_mismatch',
    };
  }
  const rows = db.prepare('SELECT * FROM runtime_schema_state').all() as Array<
    Record<string, unknown>
  >;
  const row = rows[0];
  if (
    rows.length !== 1 ||
    Number(row?.['singleton_id']) !== 1 ||
    Number(row?.['version']) !== 5 ||
    Number(row?.['base_schema_version']) !== 4 ||
    row?.['migration_id'] !== RUNTIME_LEDGER_SCHEMA_5_FIXTURE_MIGRATION_ID ||
    row?.['applied_digest'] !== fixtureSchemaDigest() ||
    row?.['base_schema_digest'] !== baseSchemaDigest() ||
    row?.['migration_status'] !== 'accepted' ||
    row?.['failure_code'] !== null ||
    !Number.isFinite(Date.parse(String(row?.['applied_at'] ?? '')))
  ) {
    return { kind: 'contradictory_schema_5_fixture', reason: 'schema_5_state_mismatch' };
  }
  if (!exactNames(names(db, 'table'), RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_TABLES)) {
    return {
      kind: 'contradictory_schema_5_fixture',
      reason: 'schema_5_table_fingerprint_mismatch',
    };
  }
  if (!exactNames(names(db, 'index'), RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_INDEXES)) {
    return {
      kind: 'contradictory_schema_5_fixture',
      reason: 'schema_5_index_fingerprint_mismatch',
    };
  }
  if (runtimeLedgerSchemaShapeDigest(db) !== fixtureShapeDigest()) {
    return {
      kind: 'contradictory_schema_5_fixture',
      reason: 'schema_5_shape_fingerprint_mismatch',
    };
  }
  const foreignKeys = db.prepare('PRAGMA foreign_key_check').all();
  const quickCheck = db.prepare('PRAGMA quick_check').get() as { quick_check?: string } | undefined;
  if (foreignKeys.length > 0 || quickCheck?.quick_check !== 'ok') {
    return { kind: 'contradictory_schema_5_fixture', reason: 'schema_5_integrity_check_failed' };
  }
  return { kind: 'supported_schema_5_fixture' };
}

export function inspectRuntimeLedgerSchemaV5Fixture(
  input: CreateSqliteExternalChangeRecoveryGraphFixtureInput,
): RuntimeLedgerSchemaV5FixtureInspection {
  const guard = resolveFixtureGuard(input);
  if (guard.kind === 'rejected') {
    return { kind: 'unsupported_fixture_source', reason: guard.reason };
  }
  const production = inspectRuntimeLedgerSchema({ dbPath: guard.databasePath });
  if (production.kind === 'supported_schema_4') {
    return { kind: 'supported_schema_4_fixture_source' };
  }
  if (production.kind !== 'unsupported_newer' || production.version !== 5) {
    return {
      kind: 'unsupported_fixture_source',
      reason:
        production.kind === 'inspection_failed'
          ? production.reason
          : `production_inspection_${production.kind}`,
    };
  }
  let binding: DescriptorBoundDatabase | undefined;
  try {
    binding = openDescriptorBoundDatabase({
      databasePath: guard.databasePath,
      expectedIdentity: guard.databaseIdentity,
      readOnly: true,
    });
    binding.db.exec('PRAGMA query_only = ON;');
    return inspectSchema5Connection(binding.db);
  } catch (error) {
    return {
      kind: 'inspection_failed',
      reason: error instanceof Error ? error.message : 'schema_5_fixture_inspection_failed',
    };
  } finally {
    binding?.close();
  }
}

export class SqliteExternalChangeRecoveryGraphFixture implements ExternalChangeRecoveryGraphPort {
  private readonly input: CreateSqliteExternalChangeRecoveryGraphFixtureInput;
  private admittedIdentity?: FixtureFileIdentity;
  private readonly admittedFixtureRootIdentity?: FixtureFileIdentity;
  private readonly admittedDatabaseParentIdentity?: FixtureFileIdentity;
  private readonly admissionRejection?: string;

  constructor(input: CreateSqliteExternalChangeRecoveryGraphFixtureInput) {
    const guard = resolveFixtureGuard(input);
    if (guard.kind === 'admitted') {
      this.input = { ...input, fixtureRoot: guard.fixtureRoot, dbPath: guard.databasePath };
      this.admittedIdentity = guard.databaseIdentity;
      this.admittedFixtureRootIdentity = guard.fixtureRootIdentity;
      this.admittedDatabaseParentIdentity = guard.databaseParentIdentity;
    } else {
      this.input = input;
      this.admissionRejection = guard.reason;
    }
  }

  async initialize(): Promise<RuntimeLedgerSchemaV5FixtureInitializationResult> {
    const guard = this.resolveAdmittedGuard();
    if (guard.kind === 'rejected') {
      return {
        status: 'fixture_guard_rejected',
        fixtureOnly: true,
        reason: guard.reason,
      };
    }
    const inspection = inspectRuntimeLedgerSchemaV5Fixture(this.input);
    if (inspection.kind === 'supported_schema_5_fixture') {
      return { status: 'ready', schemaVersion: 5, fixtureOnly: true };
    }
    if (inspection.kind !== 'supported_schema_4_fixture_source') {
      return {
        status: 'unsupported_source',
        fixtureOnly: true,
        reason: inspection.reason,
      };
    }
    return this.migrateSchema4Fixture();
  }

  async appendRecoveryGraph(
    command: AppendExternalChangeRecoveryGraphCommand,
  ): Promise<ExternalChangeRecoveryGraphWriteReceipt> {
    const base = {
      operationId: command.operationId,
      requestDigest: command.requestDigest,
    };
    const admitted = this.resolveAdmittedGuard();
    if (admitted.kind === 'rejected') {
      return {
        ...base,
        outcome: 'failed',
        durable: false,
        failureCode: admitted.reason,
      };
    }
    if (inspectRuntimeLedgerSchemaV5Fixture(this.input).kind !== 'supported_schema_5_fixture') {
      return {
        ...base,
        outcome: 'failed',
        durable: false,
        failureCode: 'schema_5_fixture_not_ready',
      };
    }
    const replayBinding = this.openReadDatabase();
    const replayDb = replayBinding.db;
    try {
      replayDb.exec('PRAGMA query_only = ON;');
      const priorReceipt = replayDb
        .prepare('SELECT * FROM operation_receipt WHERE operation_id = ?')
        .get(command.operationId) as Record<string, unknown> | undefined;
      if (priorReceipt) {
        if (priorReceipt['request_digest'] !== command.requestDigest) {
          return {
            ...base,
            outcome: 'operation_conflict',
            durable: true,
            failureCode: 'operation_id_reused_with_different_digest',
          };
        }
        const refs = JSON.parse(String(priorReceipt['refs_json'])) as Record<string, string>;
        return {
          ...base,
          outcome: 'idempotent_replay',
          durable: true,
          graphId: refs['graphId'],
          sessionRevision: Number(priorReceipt['session_revision']),
        };
      }
    } finally {
      replayBinding.close();
    }
    try {
      validateExternalChangeRecoveryGraph(command.graph);
      if (
        !command.operationId.trim() ||
        !command.principalRef.trim() ||
        !SHA256.test(command.requestDigest) ||
        command.requestDigest !== externalChangeRecoveryGraphDigest(command.graph) ||
        !Number.isSafeInteger(command.expectedSessionRevision) ||
        command.expectedSessionRevision < 0
      ) {
        throw new FixtureRejectedError('recovery_graph_command_invalid');
      }
    } catch (error) {
      return {
        ...base,
        outcome: 'rejected',
        durable: false,
        failureCode: error instanceof Error ? error.message : 'recovery_graph_invalid',
      };
    }

    let stage: StagedWritableDatabase | undefined;
    let committed = false;
    try {
      stage = this.createWritableStage('recovery_graph:before_writable_bind');
      const db = stage.db;
      this.configure(db);
      db.exec('BEGIN IMMEDIATE;');
      const priorReceipt = db
        .prepare('SELECT * FROM operation_receipt WHERE operation_id = ?')
        .get(command.operationId) as Record<string, unknown> | undefined;
      if (priorReceipt) {
        db.exec('ROLLBACK;');
        if (priorReceipt['request_digest'] !== command.requestDigest) {
          return {
            ...base,
            outcome: 'operation_conflict',
            durable: true,
            failureCode: 'operation_id_reused_with_different_digest',
          };
        }
        const refs = JSON.parse(String(priorReceipt['refs_json'])) as Record<string, string>;
        return {
          ...base,
          outcome: 'idempotent_replay',
          durable: true,
          graphId: refs['graphId'],
          sessionRevision: Number(priorReceipt['session_revision']),
        };
      }

      const graph = command.graph;
      const session = db
        .prepare('SELECT * FROM runtime_ledger_session WHERE session_id = ?')
        .get(graph.sessionRef) as Record<string, unknown> | undefined;
      if (!session || session['active_slice_ref'] !== graph.sliceRef) {
        throw new FixtureRejectedError('recovery_graph_session_or_slice_mismatch');
      }
      if (Number(session['revision']) !== command.expectedSessionRevision) {
        db.exec('ROLLBACK;');
        return { ...base, outcome: 'revision_conflict', durable: false };
      }
      if (Number(session['recovery_epoch']) !== graph.lineage.oldRecoveryEpoch) {
        throw new FixtureRejectedError('recovery_graph_old_epoch_mismatch');
      }
      this.verifyCheckpointBindings(db, graph);
      this.verifyArtifactBindings(db, graph.artifacts);
      this.insertGraph(db, command);
      this.input.failpoint?.('recovery_graph:after_graph');
      this.insertCheckpointBindings(db, graph);
      this.input.failpoint?.('recovery_graph:after_checkpoints');
      this.insertAssignmentBindings(db, graph);
      this.input.failpoint?.('recovery_graph:after_assignments');
      this.insertReceipts(db, graph);
      this.input.failpoint?.('recovery_graph:after_receipts');
      this.insertArtifacts(db, graph);
      this.input.failpoint?.('recovery_graph:after_artifacts');
      this.insertEvidenceTransitions(db, graph);
      this.input.failpoint?.('recovery_graph:after_evidence');

      const nextRevision = command.expectedSessionRevision + 1;
      db.prepare(
        `UPDATE runtime_ledger_session SET revision = ?, updated_at = ? WHERE session_id = ?`,
      ).run(nextRevision, graph.createdAt, graph.sessionRef);
      db.prepare(
        `UPDATE projection_cursor
            SET session_revision = ?, state = 'stale', updated_at = ?
          WHERE session_id = ?`,
      ).run(nextRevision, graph.createdAt, graph.sessionRef);
      this.input.failpoint?.('recovery_graph:after_session_revision');
      db.prepare(
        `INSERT INTO operation_receipt
           (operation_id, request_digest, operation_kind, session_id, outcome,
            session_revision, event_offset, refs_json, failure_code, created_at)
         VALUES (?, ?, 'append_external_change_recovery_graph_fixture', ?, 'committed', ?, NULL, ?, NULL, ?)`,
      ).run(
        command.operationId,
        command.requestDigest,
        graph.sessionRef,
        nextRevision,
        JSON.stringify({ graphId: graph.graphId, principalRef: command.principalRef }),
        graph.createdAt,
      );
      this.input.failpoint?.('recovery_graph:after_operation_receipt');
      this.input.failpoint?.('recovery_graph:before_commit');
      db.exec('COMMIT;');
      this.publishWritableStage(stage, 'recovery_graph:before_publish');
      committed = true;
      this.input.failpoint?.('recovery_graph:after_commit');
      return {
        ...base,
        outcome: 'committed',
        durable: true,
        graphId: graph.graphId,
        sessionRevision: nextRevision,
      };
    } catch (error) {
      if (!committed) {
        try {
          if (stage && !stage.sqliteClosed) stage.db.exec('ROLLBACK;');
        } catch {
          // The transaction may have failed before BEGIN or already rolled back.
        }
      }
      const guard = this.resolveAdmittedGuard();
      const guardReason = guard.kind === 'rejected' ? guard.reason : undefined;
      const publicationFailure = this.publicationFailureReason(error);
      return {
        ...base,
        outcome:
          committed || stage?.publicationStarted
            ? 'outcome_unknown'
            : guardReason || error instanceof FixtureRejectedError
              ? 'rejected'
              : 'failed',
        durable: false,
        failureCode:
          publicationFailure ??
          guardReason ??
          (error instanceof Error ? error.message : 'recovery_graph_write_failed'),
      };
    } finally {
      this.discardWritableStage(stage);
    }
  }

  async readRecoveryGraph(graphId: string): Promise<ExternalChangeRecoveryGraphReadResult> {
    if (!graphId.trim()) return { status: 'corrupt', failureCode: 'graph_id_missing' };
    const admitted = this.resolveAdmittedGuard();
    if (admitted.kind === 'rejected') {
      return { status: 'corrupt', failureCode: admitted.reason };
    }
    if (inspectRuntimeLedgerSchemaV5Fixture(this.input).kind !== 'supported_schema_5_fixture') {
      return { status: 'corrupt', failureCode: 'schema_5_fixture_not_ready' };
    }
    const binding = this.openReadDatabase();
    const db = binding.db;
    try {
      db.exec('PRAGMA query_only = ON; PRAGMA foreign_keys = ON;');
      const row = db
        .prepare('SELECT * FROM external_change_recovery_graph WHERE graph_id = ?')
        .get(graphId) as Record<string, unknown> | undefined;
      if (!row) return { status: 'not_found' };
      const graph = this.reconstructGraph(db, row);
      validateExternalChangeRecoveryGraph(graph);
      if (externalChangeRecoveryGraphDigest(graph) !== String(row['request_digest'])) {
        throw new Error('recovery_graph_digest_mismatch');
      }
      return { status: 'found', graph };
    } catch (error) {
      return {
        status: 'corrupt',
        failureCode: error instanceof Error ? error.message : 'recovery_graph_read_failed',
      };
    } finally {
      binding.close();
    }
  }

  async readSchema4CompatibilityProjection(
    sessionId: string,
  ): Promise<RuntimeLedgerProjectionSnapshot | null> {
    if (this.resolveAdmittedGuard().kind === 'rejected') return null;
    if (inspectRuntimeLedgerSchemaV5Fixture(this.input).kind !== 'supported_schema_5_fixture') {
      return null;
    }
    const binding = this.openReadDatabase();
    const db = binding.db;
    try {
      db.exec('PRAGMA query_only = ON; PRAGMA foreign_keys = ON;');
      const session = db
        .prepare('SELECT * FROM runtime_ledger_session WHERE session_id = ?')
        .get(sessionId) as Record<string, unknown> | undefined;
      if (!session) return null;
      const events = db
        .prepare('SELECT * FROM work_history_event WHERE session_id = ? ORDER BY event_offset')
        .all(sessionId) as Array<Record<string, unknown>>;
      const checkpointRows = db
        .prepare(
          `SELECT * FROM work_checkpoint
            WHERE session_id = ?
            ORDER BY canonical_event_offset, created_at, checkpoint_id`,
        )
        .all(sessionId) as Array<Record<string, unknown>>;
      return {
        sessionId,
        sessionRevision: Number(session['revision']),
        lastEventOffset:
          events.length === 0 ? 0 : Number(events[events.length - 1]?.['event_offset'] ?? 0),
        events: events.map(row => ({
          schemaVersion: 'collab-work-history-event/v1' as const,
          eventId: String(row['event_id']),
          eventType: String(row['event_type']),
          sessionRef: String(row['session_id']),
          sliceRef: optionalString(row['slice_ref']),
          runRef: optionalString(row['run_id']),
          assignmentRef: optionalString(row['assignment_id']),
          sessionSequence: Number(row['session_sequence']),
          recoveryEpoch: Number(row['recovery_epoch']),
          correlationId: String(row['correlation_id']),
          causationId: String(row['causation_id']),
          actorRef: String(row['actor_ref']),
          authorityRef: optionalString(row['authority_ref']),
          classification: row['classification'] as 'public' | 'internal' | 'restricted',
          occurredAt: String(row['occurred_at']),
          evidenceRefs: parseStringArray(row['evidence_refs_json'], 'event_evidence_refs'),
          payloadDigest: String(row['payload_digest']),
          previousEventDigest: optionalString(row['previous_event_digest']),
        })),
        checkpoints: checkpointRows.map(row => {
          const resources = db
            .prepare(
              `SELECT * FROM work_checkpoint_resource
                WHERE checkpoint_id = ? ORDER BY resource_ref`,
            )
            .all(String(row['checkpoint_id'])) as Array<Record<string, unknown>>;
          return {
            checkpointId: String(row['checkpoint_id']),
            checkpointKind: row['checkpoint_kind'] as
              | 'activation'
              | 'output'
              | 'validation'
              | 'pre_fan_in'
              | 'post_fan_in'
              | 'pause'
              | 'recovery'
              | 'delivery'
              | 'manual'
              | 'close',
            sessionRef: String(row['session_id']),
            sliceRef: String(row['slice_ref']),
            runRef: String(row['run_id']),
            recoveryEpoch: Number(row['recovery_epoch']),
            canonicalEventOffset: Number(row['canonical_event_offset']),
            sessionSequence: Number(row['session_sequence']),
            sessionRevision: Number(row['session_revision']),
            projectionRevision: Number(row['projection_revision']),
            stateDigest: String(row['state_digest']),
            sourceRevisionRef: optionalString(row['source_revision_ref']),
            resourceSnapshots: resources.map(resource => ({
              resourceRef: String(resource['resource_ref']),
              ownershipClaimRef: String(resource['ownership_claim_ref']),
              contentDigest: String(resource['content_digest']),
              artifactRef: optionalString(resource['artifact_ref']),
              recovery: resource['recovery'] as 'restorable' | 'reference_only',
            })),
            validationRefs: parseStringArray(row['validation_refs_json'], 'validation_refs'),
            decisionRefs: parseStringArray(row['decision_refs_json'], 'decision_refs'),
            externalEffectRefs: parseStringArray(row['external_refs_json'], 'external_refs'),
            continuationRef: String(row['continuation_ref']),
            createdAt: String(row['created_at']),
            createdBy: String(row['created_by']),
          };
        }),
      };
    } finally {
      binding.close();
    }
  }

  async readRollbackSelection(
    graphId: string,
  ): Promise<ExternalChangeRecoveryRollbackSelection | null> {
    const result = await this.readRecoveryGraph(graphId);
    if (result.status !== 'found') return null;
    const receipt = result.graph.receipts.find(item => item.role === 'rollback_selection');
    if (!receipt) return null;
    return {
      mode: 'v4_aware_activation_off',
      writersActive: false,
      compatibilityProjectionRef: `schema4-compat:${result.graph.sessionRef}:${graphId}`,
      receipt,
    };
  }

  private migrateSchema4Fixture(): RuntimeLedgerSchemaV5FixtureInitializationResult {
    let stage: StagedWritableDatabase | undefined;
    let committed = false;
    try {
      stage = this.createWritableStage('fixture_v5:before_writable_bind');
      const db = stage.db;
      this.configure(db);
      this.input.failpoint?.('fixture_v5:before_recheck');
      db.exec('BEGIN EXCLUSIVE;');
      this.input.failpoint?.('fixture_v5:after_lease');
      this.assertSchema4UnderLease(db);
      this.input.failpoint?.('fixture_v5:after_recheck');
      this.input.failpoint?.('fixture_v5:before_schema');
      db.exec(RUNTIME_LEDGER_V5_FIXTURE_STATE_DDL);
      db.exec(RUNTIME_LEDGER_V5_FIXTURE_DDL);
      this.input.failpoint?.('fixture_v5:after_schema');
      const now = this.now();
      db.prepare(
        `INSERT INTO runtime_schema_state
           (singleton_id, version, migration_id, applied_digest, base_schema_version,
            base_schema_digest, migration_status, failure_code, applied_at)
         VALUES (1, 5, ?, ?, 4, ?, 'accepted', NULL, ?)`,
      ).run(
        RUNTIME_LEDGER_SCHEMA_5_FIXTURE_MIGRATION_ID,
        fixtureSchemaDigest(),
        baseSchemaDigest(),
        now,
      );
      db.exec('DROP TABLE runtime_schema_state_v4;');
      this.input.failpoint?.('fixture_v5:after_state');
      db.prepare(
        `INSERT INTO operation_receipt
           (operation_id, request_digest, operation_kind, session_id, outcome,
            session_revision, event_offset, refs_json, failure_code, created_at)
         VALUES (?, ?, 'schema_migration_fixture', NULL, 'committed', NULL, NULL, ?, NULL, ?)`,
      ).run(
        MIGRATION_OPERATION_ID,
        fixtureSchemaDigest(),
        JSON.stringify({ baseSchemaVersion: '4', schemaVersion: '5', fixtureOnly: 'true' }),
        now,
      );
      db.exec('PRAGMA user_version = 5;');
      if (db.prepare('PRAGMA foreign_key_check').all().length > 0) {
        throw new Error('fixture_v5_foreign_key_failure');
      }
      this.input.failpoint?.('fixture_v5:before_commit');
      db.exec('COMMIT;');
      this.publishWritableStage(stage, 'fixture_v5:before_publish');
      committed = true;
      this.input.failpoint?.('fixture_v5:after_commit');
      return { status: 'ready', schemaVersion: 5, migratedFrom: 4, fixtureOnly: true };
    } catch (error) {
      if (!committed) {
        try {
          if (stage && !stage.sqliteClosed) stage.db.exec('ROLLBACK;');
        } catch {
          // BEGIN may not have completed.
        }
      }
      return {
        status: 'migration_failed',
        fixtureOnly: true,
        reason: this.fixtureFailureReason(error, 'fixture_v5_migration_failed'),
      };
    } finally {
      this.discardWritableStage(stage);
    }
  }

  private resolveAdmittedGuard(): FixtureGuardResult {
    if (this.admissionRejection) {
      return { kind: 'rejected', reason: this.admissionRejection };
    }
    const current = resolveFixtureGuard(this.input);
    if (current.kind === 'rejected') return current;
    if (
      !sameFileIdentity(this.admittedIdentity, current.databaseIdentity) ||
      !sameFileIdentity(this.admittedFixtureRootIdentity, current.fixtureRootIdentity) ||
      !sameFileIdentity(this.admittedDatabaseParentIdentity, current.databaseParentIdentity)
    ) {
      return { kind: 'rejected', reason: 'fixture_database_identity_mismatch' };
    }
    return current;
  }

  private fixtureFailureReason(error: unknown, fallback: string): string {
    const publicationFailure = this.publicationFailureReason(error);
    if (publicationFailure) return publicationFailure;
    const current = this.resolveAdmittedGuard();
    if (current.kind === 'rejected') return current.reason;
    return error instanceof Error ? error.message : fallback;
  }

  private publicationFailureReason(error: unknown): string | undefined {
    if (!(error instanceof FixtureRejectedError)) return undefined;
    return [
      'fixture_destination_identity_mismatch_restored',
      'fixture_destination_exchange_uncertain',
    ].includes(error.message)
      ? error.message
      : undefined;
  }

  private openReadDatabase(): DescriptorBoundDatabase {
    return openDescriptorBoundDatabase({
      databasePath: this.input.dbPath,
      expectedIdentity: this.admittedIdentity,
      readOnly: true,
    });
  }

  private createWritableStage(
    failpoint: 'fixture_v5:before_writable_bind' | 'recovery_graph:before_writable_bind',
  ): StagedWritableDatabase {
    const admitted = this.resolveAdmittedGuard();
    if (admitted.kind === 'rejected' || !admitted.databaseIdentity) {
      throw new FixtureRejectedError(
        admitted.kind === 'rejected' ? admitted.reason : 'fixture_database_identity_unavailable',
      );
    }
    const databaseName = basename(this.input.dbPath);
    if (!validRelativeName(databaseName)) {
      throw new FixtureRejectedError('fixture_database_name_invalid');
    }
    let parentFd: number | undefined;
    let sourceFd: number | undefined;
    let stageFd: number | undefined;
    let stageName: string | undefined;
    let stageIdentity: FixtureFileIdentity | undefined;
    let stageDatabaseIdentity: FixtureFileIdentity | undefined;
    let binding: DescriptorBoundDatabase | undefined;
    try {
      parentFd = this.openHeldParentDirectory();
      this.assertHeldSourceState(parentFd);
      sourceFd = openSync(this.input.dbPath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
      const source = fstatSync(sourceFd, { bigint: true });
      if (
        source.nlink !== 1n ||
        !source.isFile() ||
        !sameFileIdentity(this.admittedIdentity, fileIdentity(source))
      ) {
        throw new FixtureRejectedError('fixture_database_identity_mismatch');
      }

      const created = runPosixDirFdHelper<{
        readonly stageName: string;
        readonly stage: PosixEntryReceipt;
        readonly database: PosixEntryReceipt;
      }>({
        parentFd,
        available: this.input.isPosixDirFdHelperAvailable,
        request: {
          action: 'create_stage',
          prefix: `.${databaseName}.fixture-stage-`,
          databaseName,
        },
      });
      stageName = created.stageName;
      if (
        !validRelativeName(stageName) ||
        created.stage.kind !== 'directory' ||
        created.database.kind !== 'file' ||
        BigInt(created.database.links) !== 1n
      ) {
        throw new FixtureRejectedError('fixture_stage_identity_invalid');
      }
      stageIdentity = receiptIdentity(created.stage);
      const databaseIdentity = receiptIdentity(created.database);
      stageDatabaseIdentity = databaseIdentity;
      const directoryPath = join(dirname(this.input.dbPath), stageName);
      const databasePath = join(directoryPath, databaseName);
      stageFd = openSync(databasePath, fsConstants.O_RDWR | fsConstants.O_NOFOLLOW);
      const openedStage = fstatSync(stageFd, { bigint: true });
      if (
        !openedStage.isFile() ||
        openedStage.nlink !== 1n ||
        !sameFileIdentity(databaseIdentity, fileIdentity(openedStage))
      ) {
        throw new FixtureRejectedError('fixture_stage_identity_invalid');
      }
      const stageBytes = Buffer.from(readFileSync(sourceFd));
      if (
        stageBytes.length < 20 ||
        stageBytes.subarray(0, 16).toString('utf8') !== 'SQLite format 3\u0000' ||
        ![1, 2].includes(stageBytes[18] ?? 0) ||
        ![1, 2].includes(stageBytes[19] ?? 0)
      ) {
        throw new FixtureRejectedError('fixture_database_header_invalid');
      }
      // A closed WAL database has already checkpointed its durable pages. The private copy
      // uses rollback-format header bytes so its descriptor-bound SQLite handle can switch
      // to an in-memory journal without attempting sidecars beside /dev/fd or /proc/self/fd.
      stageBytes[18] = 1;
      stageBytes[19] = 1;
      writeFileSync(stageFd, stageBytes);
      fsyncSync(stageFd);
      closeSync(stageFd);
      stageFd = undefined;
      closeSync(sourceFd);
      sourceFd = undefined;

      binding = openDescriptorBoundDatabase({
        databasePath,
        expectedIdentity: databaseIdentity,
        readOnly: false,
        beforeSqliteBind: () => this.input.failpoint?.(failpoint),
      });
      const journalMode = binding.db.prepare('PRAGMA journal_mode = MEMORY').get() as
        | { journal_mode?: string }
        | undefined;
      if (journalMode?.journal_mode !== 'memory') {
        throw new FixtureRejectedError('fixture_stage_journal_binding_failed');
      }
      const openedBinding = binding;
      return {
        db: openedBinding.db,
        closeSqlite: () => openedBinding.close(),
        directoryPath,
        databasePath,
        parentFd,
        stageName,
        databaseName,
        stageIdentity,
        databaseIdentity,
        destinationIdentity: admitted.databaseIdentity,
        sqliteClosed: false,
        parentClosed: false,
        publicationStarted: false,
        cleanupSafe: true,
        cleanupDatabaseIdentity: databaseIdentity,
      };
    } catch (error) {
      try {
        binding?.close();
      } catch {
        // The descriptor is still closed by the binding's finally block.
      }
      if (stageFd !== undefined) closeSync(stageFd);
      if (sourceFd !== undefined) closeSync(sourceFd);
      try {
        if (parentFd !== undefined && stageName && stageIdentity && stageDatabaseIdentity) {
          this.removeHeldStage(
            parentFd,
            stageName,
            databaseName,
            stageIdentity,
            stageDatabaseIdentity,
          );
        }
      } finally {
        if (parentFd !== undefined) closeSync(parentFd);
      }
      const current = this.resolveAdmittedGuard();
      if (current.kind === 'rejected') throw new FixtureRejectedError(current.reason);
      throw error;
    }
  }

  private publishWritableStage(
    stage: StagedWritableDatabase,
    failpoint: 'fixture_v5:before_publish' | 'recovery_graph:before_publish',
  ): void {
    stage.db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
    const journalMode = stage.db.prepare('PRAGMA journal_mode = DELETE').get() as
      | { journal_mode?: string }
      | undefined;
    if (journalMode?.journal_mode !== 'delete') {
      throw new FixtureRejectedError('fixture_stage_checkpoint_failed');
    }
    stage.closeSqlite();
    stage.sqliteClosed = true;

    const stageFd = openSync(stage.databasePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
    try {
      const staged = fstatSync(stageFd, { bigint: true });
      if (staged.nlink !== 1n || !sameFileIdentity(stage.databaseIdentity, fileIdentity(staged))) {
        throw new FixtureRejectedError('fixture_stage_identity_invalid');
      }
      fsyncSync(stageFd);
      this.input.failpoint?.(failpoint);
      const admitted = this.resolveAdmittedGuard();
      if (admitted.kind === 'rejected') {
        throw new FixtureRejectedError(admitted.reason);
      }
      this.assertHeldSourceState(stage.parentFd);
      if (
        this.input.publicationTestSiblingSwapName !== undefined &&
        !validRelativeName(this.input.publicationTestSiblingSwapName)
      ) {
        throw new FixtureRejectedError('fixture_publication_test_swap_name_invalid');
      }
      stage.publicationStarted = true;
      stage.cleanupSafe = false;
      let published:
        | {
            readonly published: true;
            readonly parent: PosixEntryReceipt;
            readonly database: PosixEntryReceipt;
            readonly displaced: PosixEntryReceipt;
          }
        | {
            readonly published: false;
            readonly restored: boolean;
            readonly uncertain?: boolean;
            readonly parent?: PosixEntryReceipt;
            readonly stageDatabase?: PosixEntryReceipt;
            readonly destination?: PosixEntryReceipt;
          };
      try {
        published = runPosixDirFdHelper<typeof published>({
          parentFd: stage.parentFd,
          available: this.input.isPosixDirFdHelperAvailable,
          request: {
            action: 'publish',
            stageName: stage.stageName,
            databaseName: stage.databaseName,
            stageIdentity: identityRequest(stage.stageIdentity),
            databaseIdentity: identityRequest(stage.databaseIdentity),
            destinationIdentity: identityRequest(stage.destinationIdentity),
            testSwapName: this.input.publicationTestSiblingSwapName,
          },
        });
      } catch (error) {
        stage.cleanupSafe = false;
        throw error;
      }
      if (!published.published) {
        if (
          !published.restored ||
          !published.parent ||
          !published.stageDatabase ||
          !published.destination ||
          published.destination.kind !== 'file' ||
          BigInt(published.destination.links) !== 1n ||
          !sameFileIdentity(stage.databaseIdentity, receiptIdentity(published.stageDatabase)) ||
          !sameFileIdentity(this.admittedDatabaseParentIdentity, receiptIdentity(published.parent))
        ) {
          stage.cleanupSafe = false;
          throw new FixtureRejectedError('fixture_destination_exchange_uncertain');
        }
        stage.cleanupSafe = true;
        throw new FixtureRejectedError('fixture_destination_identity_mismatch_restored');
      }
      const renamedStage = fstatSync(stageFd, { bigint: true });
      if (
        published.database.kind !== 'file' ||
        BigInt(published.database.links) !== 1n ||
        !sameFileIdentity(stage.databaseIdentity, receiptIdentity(published.database)) ||
        !sameFileIdentity(stage.destinationIdentity, receiptIdentity(published.displaced)) ||
        !sameFileIdentity(stage.databaseIdentity, fileIdentity(renamedStage)) ||
        !sameFileIdentity(this.admittedDatabaseParentIdentity, receiptIdentity(published.parent))
      ) {
        throw new FixtureRejectedError('fixture_published_identity_mismatch');
      }
      stage.cleanupDatabaseIdentity = receiptIdentity(published.displaced);
      stage.cleanupSafe = true;
      const durableParent = fstatSync(stage.parentFd, { bigint: true });
      if (!sameFileIdentity(this.admittedDatabaseParentIdentity, fileIdentity(durableParent))) {
        throw new FixtureRejectedError('fixture_database_parent_identity_mismatch');
      }
      this.admittedIdentity = stage.databaseIdentity;
    } finally {
      closeSync(stageFd);
    }
    this.cleanupHeldStage(stage);
  }

  private discardWritableStage(stage: StagedWritableDatabase | undefined): void {
    if (!stage) return;
    if (!stage.sqliteClosed) {
      try {
        stage.closeSqlite();
      } catch {
        // The staged SQLite handle may already be closed after a failed finalization.
      }
      stage.sqliteClosed = true;
    }
    try {
      if (stage.cleanupSafe) {
        this.cleanupHeldStage(stage);
      }
    } finally {
      if (!stage.parentClosed) {
        closeSync(stage.parentFd);
        stage.parentClosed = true;
      }
    }
  }

  private openHeldParentDirectory(): number {
    if (typeof fsConstants.O_DIRECTORY !== 'number' || typeof fsConstants.O_NOFOLLOW !== 'number') {
      throw new FixtureRejectedError('fixture_directory_descriptor_unsupported');
    }
    const fd = openSync(
      dirname(this.input.dbPath),
      fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW,
    );
    try {
      const parent = fstatSync(fd, { bigint: true });
      if (
        !parent.isDirectory() ||
        !sameFileIdentity(this.admittedDatabaseParentIdentity, fileIdentity(parent))
      ) {
        throw new FixtureRejectedError('fixture_database_parent_identity_mismatch');
      }
      return fd;
    } catch (error) {
      closeSync(fd);
      throw error;
    }
  }

  private assertHeldSourceState(parentFd: number): void {
    const databaseName = basename(this.input.dbPath);
    const walName = `${databaseName}-wal`;
    const shmName = `${databaseName}-shm`;
    const receipt = runPosixDirFdHelper<PosixInspectReceipt>({
      parentFd,
      available: this.input.isPosixDirFdHelperAvailable,
      request: { action: 'inspect', names: [databaseName, walName, shmName] },
    });
    if (
      receipt.parent.kind !== 'directory' ||
      !sameFileIdentity(this.admittedDatabaseParentIdentity, receiptIdentity(receipt.parent))
    ) {
      throw new FixtureRejectedError('fixture_database_parent_identity_mismatch');
    }
    const database = receipt.entries[databaseName];
    if (
      !database ||
      database.kind !== 'file' ||
      BigInt(database.links) !== 1n ||
      !sameFileIdentity(this.admittedIdentity, receiptIdentity(database))
    ) {
      throw new FixtureRejectedError('fixture_database_identity_mismatch');
    }
    for (const [name, mustBeEmpty] of [
      [walName, true],
      [shmName, false],
    ] as const) {
      const sidecar = receipt.entries[name];
      if (
        sidecar &&
        (sidecar.kind !== 'file' ||
          BigInt(sidecar.links) !== 1n ||
          (mustBeEmpty && BigInt(sidecar.size) !== 0n))
      ) {
        throw new FixtureRejectedError('fixture_database_has_live_sidecars');
      }
    }
  }

  private removeHeldStage(
    parentFd: number,
    stageName: string,
    databaseName: string,
    stageIdentity: FixtureFileIdentity,
    databaseIdentity: FixtureFileIdentity,
  ): void {
    const result = runPosixDirFdHelper<{
      readonly removed: boolean;
      readonly restored?: boolean;
      readonly uncertain?: boolean;
    }>({
      parentFd,
      available: this.input.isPosixDirFdHelperAvailable,
      request: {
        action: 'cleanup',
        stageName,
        databaseName,
        stageIdentity: identityRequest(stageIdentity),
        databaseIdentity: identityRequest(databaseIdentity),
        cleanupTestSwapName: this.input.cleanupTestSiblingSwapName,
      },
    });
    if (result.removed) return;
    if (result.restored) {
      throw new FixtureRejectedError('fixture_stage_cleanup_identity_mismatch_restored');
    }
    throw new FixtureRejectedError('fixture_stage_cleanup_identity_uncertain');
  }

  private cleanupHeldStage(stage: StagedWritableDatabase): void {
    stage.cleanupSafe = false;
    this.removeHeldStage(
      stage.parentFd,
      stage.stageName,
      stage.databaseName,
      stage.stageIdentity,
      stage.cleanupDatabaseIdentity,
    );
  }

  private assertSchema4UnderLease(db: DatabaseSyncInstance): void {
    const userVersion = Number(
      (db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined)
        ?.user_version ?? 0,
    );
    const rows = db.prepare('SELECT * FROM runtime_schema_state').all() as Array<
      Record<string, unknown>
    >;
    const state = rows[0];
    if (
      userVersion !== 4 ||
      rows.length !== 1 ||
      Number(state?.['version']) !== 4 ||
      state?.['migration_id'] !== RUNTIME_LEDGER_MIGRATION_ID ||
      state?.['applied_digest'] !== baseSchemaDigest() ||
      state?.['migration_status'] !== 'accepted' ||
      state?.['failure_code'] !== null ||
      !runtimeLedgerSchemaMatchesExpectedShape(db, 4)
    ) {
      throw new Error('fixture_v5_schema_4_recheck_failed');
    }
  }

  private configure(db: DatabaseSyncInstance): void {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(`PRAGMA busy_timeout = ${Math.max(0, this.input.busyTimeoutMs ?? 250)};`);
  }

  private now(): string {
    return this.input.now?.() ?? new Date().toISOString();
  }

  private verifyCheckpointBindings(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    for (const checkpoint of graph.checkpoints) {
      const row = db
        .prepare('SELECT session_id, state_digest FROM work_checkpoint WHERE checkpoint_id = ?')
        .get(checkpoint.checkpointRef) as Record<string, unknown> | undefined;
      if (
        !row ||
        row['session_id'] !== graph.sessionRef ||
        row['state_digest'] !== checkpoint.stateDigest
      ) {
        throw new FixtureRejectedError('recovery_graph_checkpoint_binding_mismatch');
      }
    }
  }

  private verifyArtifactBindings(
    db: DatabaseSyncInstance,
    artifacts: readonly ExternalChangeRecoveryArtifactRef[],
  ): void {
    for (const artifact of artifacts) {
      if (artifact.classification === 'restricted') continue;
      if (artifact.contentMode === 'metadata_only') continue;
      const digest = artifact.artifactRef.startsWith('sha256:')
        ? artifact.artifactRef.slice('sha256:'.length)
        : '';
      const row = db
        .prepare(
          'SELECT content_digest, classification FROM immutable_artifact WHERE content_digest = ?',
        )
        .get(digest) as Record<string, unknown> | undefined;
      if (
        digest !== artifact.contentDigest ||
        !row ||
        row['content_digest'] !== artifact.contentDigest ||
        row['classification'] !== artifact.classification
      ) {
        throw new FixtureRejectedError('recovery_graph_artifact_classification_mismatch');
      }
    }
  }

  private insertGraph(
    db: DatabaseSyncInstance,
    command: AppendExternalChangeRecoveryGraphCommand,
  ): void {
    const graph = command.graph;
    db.prepare(
      `INSERT INTO external_change_recovery_graph
         (graph_id, graph_schema_version, operation_id, request_digest, session_id, slice_ref,
          prior_objective_ref, prior_objective_revision, prior_plan_ref, prior_plan_revision,
          prior_revision_digest, next_objective_ref, next_objective_revision, next_plan_ref,
          next_plan_revision, next_revision_digest, impact_review_ref, impact_packet_digest,
          hitl_decision_ref, hitl_decision_digest, hitl_decision, hitl_authority_ref,
          repository_ref, commit_ref, tree_ref, worktree_ref, selected_base_ref,
          integration_target_ref, refreshed_context_digest, recovery_plan_ref,
          recovery_plan_digest, old_recovery_epoch, new_recovery_epoch, prior_run_ref,
          new_run_ref, prior_task_ref, new_task_ref, prior_dispatch_ref, new_dispatch_ref,
          prior_assignment_ref, new_assignment_ref, prior_attempt_ref, new_attempt_ref, created_at)
       VALUES (${Array.from({ length: 44 }, () => '?').join(', ')})`,
    ).run(
      graph.graphId,
      graph.schemaVersion,
      command.operationId,
      command.requestDigest,
      graph.sessionRef,
      graph.sliceRef,
      graph.priorRevision.objectiveRef,
      graph.priorRevision.objectiveRevision,
      graph.priorRevision.planRef,
      graph.priorRevision.planRevision,
      graph.priorRevision.revisionDigest,
      graph.nextRevision.objectiveRef,
      graph.nextRevision.objectiveRevision,
      graph.nextRevision.planRef,
      graph.nextRevision.planRevision,
      graph.nextRevision.revisionDigest,
      graph.acceptedDecision.impactReviewRef,
      graph.acceptedDecision.impactPacketDigest,
      graph.acceptedDecision.decisionRef,
      graph.acceptedDecision.decisionDigest,
      graph.acceptedDecision.decision,
      graph.acceptedDecision.authorityRef,
      graph.repository.repositoryRef,
      graph.repository.commitRef,
      graph.repository.treeRef,
      graph.repository.worktreeRef,
      graph.repository.selectedBaseRef,
      graph.repository.integrationTargetRef,
      graph.refreshedContextDigest,
      graph.recoveryPlanRef,
      graph.recoveryPlanDigest,
      graph.lineage.oldRecoveryEpoch,
      graph.lineage.newRecoveryEpoch,
      graph.lineage.priorRunRef,
      graph.lineage.newRunRef,
      graph.lineage.priorTaskRef,
      graph.lineage.newTaskRef,
      graph.lineage.priorDispatchRef,
      graph.lineage.newDispatchRef,
      graph.lineage.priorAssignmentRef,
      graph.lineage.newAssignmentRef,
      graph.lineage.priorAttemptRef,
      graph.lineage.newAttemptRef,
      graph.createdAt,
    );
  }

  private insertCheckpointBindings(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    const insert = db.prepare(
      `INSERT INTO external_change_recovery_checkpoint
         (graph_id, role, checkpoint_ref, state_digest) VALUES (?, ?, ?, ?)`,
    );
    graph.checkpoints.forEach(item =>
      insert.run(graph.graphId, item.role, item.checkpointRef, item.stateDigest),
    );
  }

  private insertAssignmentBindings(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    const insert = db.prepare(
      `INSERT INTO external_change_recovery_assignment
         (graph_id, prior_assignment_ref, disposition, next_assignment_ref, contribution_refs_json)
       VALUES (?, ?, ?, ?, ?)`,
    );
    graph.assignments.forEach(item =>
      insert.run(
        graph.graphId,
        item.priorAssignmentRef,
        item.disposition,
        item.nextAssignmentRef ?? null,
        JSON.stringify(item.contributionRefs),
      ),
    );
  }

  private insertReceipts(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    const insert = db.prepare(
      `INSERT INTO external_change_recovery_receipt
         (graph_id, role, receipt_ref, receipt_digest, outcome, occurred_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    graph.receipts.forEach(item =>
      insert.run(
        graph.graphId,
        item.role,
        item.receiptRef,
        item.receiptDigest,
        item.outcome,
        item.occurredAt,
      ),
    );
  }

  private insertArtifacts(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    const insert = db.prepare(
      `INSERT INTO external_change_recovery_artifact
         (graph_id, artifact_ref, content_digest, classification, content_mode, source_ref,
          retention_policy_ref, lifecycle_state, expires_at, expiry_receipt_ref,
          legal_hold_ref, superseded_by_ref)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    graph.artifacts.forEach(item =>
      insert.run(
        graph.graphId,
        item.artifactRef,
        item.contentDigest,
        item.classification,
        item.contentMode,
        item.sourceRef ?? null,
        item.retentionPolicyRef,
        item.lifecycleState,
        item.expiresAt ?? null,
        item.expiryReceiptRef ?? null,
        item.legalHoldRef ?? null,
        item.supersededByRef ?? null,
      ),
    );
  }

  private insertEvidenceTransitions(
    db: DatabaseSyncInstance,
    graph: ExternalChangeRecoveryGraphSnapshot,
  ): void {
    const insert = db.prepare(
      `INSERT INTO external_change_recovery_evidence_transition
         (graph_id, evidence_ref, transition, decision_ref, replacement_ref)
       VALUES (?, ?, ?, ?, ?)`,
    );
    graph.evidenceTransitions.forEach(item =>
      insert.run(
        graph.graphId,
        item.evidenceRef,
        item.transition,
        item.decisionRef,
        item.replacementRef ?? null,
      ),
    );
  }

  private reconstructGraph(
    db: DatabaseSyncInstance,
    row: Record<string, unknown>,
  ): ExternalChangeRecoveryGraphSnapshot {
    const graphId = String(row['graph_id']);
    const checkpoints = db
      .prepare(
        `SELECT * FROM external_change_recovery_checkpoint
          WHERE graph_id = ? ORDER BY role`,
      )
      .all(graphId) as Array<Record<string, unknown>>;
    const assignments = db
      .prepare(
        `SELECT * FROM external_change_recovery_assignment
          WHERE graph_id = ? ORDER BY prior_assignment_ref`,
      )
      .all(graphId) as Array<Record<string, unknown>>;
    const receipts = db
      .prepare(`SELECT * FROM external_change_recovery_receipt WHERE graph_id = ? ORDER BY role`)
      .all(graphId) as Array<Record<string, unknown>>;
    const artifacts = db
      .prepare(
        `SELECT * FROM external_change_recovery_artifact
          WHERE graph_id = ? ORDER BY artifact_ref`,
      )
      .all(graphId) as Array<Record<string, unknown>>;
    const evidence = db
      .prepare(
        `SELECT * FROM external_change_recovery_evidence_transition
          WHERE graph_id = ? ORDER BY evidence_ref`,
      )
      .all(graphId) as Array<Record<string, unknown>>;
    return {
      schemaVersion: 'collab-external-change-recovery-graph/v1',
      graphId,
      sessionRef: String(row['session_id']),
      sliceRef: String(row['slice_ref']),
      priorRevision: {
        objectiveRef: String(row['prior_objective_ref']),
        objectiveRevision: Number(row['prior_objective_revision']),
        planRef: String(row['prior_plan_ref']),
        planRevision: Number(row['prior_plan_revision']),
        revisionDigest: String(row['prior_revision_digest']),
      },
      nextRevision: {
        objectiveRef: String(row['next_objective_ref']),
        objectiveRevision: Number(row['next_objective_revision']),
        planRef: String(row['next_plan_ref']),
        planRevision: Number(row['next_plan_revision']),
        revisionDigest: String(row['next_revision_digest']),
      },
      acceptedDecision: {
        impactReviewRef: String(row['impact_review_ref']),
        impactPacketDigest: String(row['impact_packet_digest']),
        decisionRef: String(row['hitl_decision_ref']),
        decisionDigest: String(row['hitl_decision_digest']),
        decision: row['hitl_decision'] as 'approve_pause_and_replan' | 'approve_owner_transfer',
        authorityRef: String(row['hitl_authority_ref']),
      },
      checkpoints: checkpoints.map(item => ({
        role: item['role'] as 'pre_change' | 'pre_recovery' | 'accepted_target',
        checkpointRef: String(item['checkpoint_ref']),
        stateDigest: String(item['state_digest']),
      })),
      repository: {
        repositoryRef: String(row['repository_ref']),
        commitRef: String(row['commit_ref']),
        treeRef: String(row['tree_ref']),
        worktreeRef: String(row['worktree_ref']),
        selectedBaseRef: String(row['selected_base_ref']),
        integrationTargetRef: String(row['integration_target_ref']),
      },
      assignments: assignments.map(item => ({
        disposition: item['disposition'] as 'affected' | 'preserved',
        priorAssignmentRef: String(item['prior_assignment_ref']),
        nextAssignmentRef: optionalString(item['next_assignment_ref']),
        contributionRefs: parseStringArray(
          item['contribution_refs_json'],
          'assignment_contribution_refs',
        ),
      })),
      refreshedContextDigest: String(row['refreshed_context_digest']),
      recoveryPlanRef: String(row['recovery_plan_ref']),
      recoveryPlanDigest: String(row['recovery_plan_digest']),
      lineage: {
        oldRecoveryEpoch: Number(row['old_recovery_epoch']),
        newRecoveryEpoch: Number(row['new_recovery_epoch']),
        priorRunRef: String(row['prior_run_ref']),
        newRunRef: String(row['new_run_ref']),
        priorTaskRef: String(row['prior_task_ref']),
        newTaskRef: String(row['new_task_ref']),
        priorDispatchRef: String(row['prior_dispatch_ref']),
        newDispatchRef: String(row['new_dispatch_ref']),
        priorAssignmentRef: String(row['prior_assignment_ref']),
        newAssignmentRef: String(row['new_assignment_ref']),
        priorAttemptRef: String(row['prior_attempt_ref']),
        newAttemptRef: String(row['new_attempt_ref']),
      },
      receipts: receipts.map(item => ({
        role: item['role'] as
          | 'operation'
          | 'final_validation'
          | 'settlement'
          | 'generation_gc'
          | 'rollback_selection',
        receiptRef: String(item['receipt_ref']),
        receiptDigest: String(item['receipt_digest']),
        outcome: item['outcome'] as
          | 'committed'
          | 'passed'
          | 'settled'
          | 'eligible'
          | 'activation_off_selected',
        occurredAt: String(item['occurred_at']),
      })),
      artifacts: artifacts.map(item => ({
        artifactRef: String(item['artifact_ref']),
        contentDigest: String(item['content_digest']),
        classification: item['classification'] as 'public' | 'internal' | 'restricted',
        contentMode: item['content_mode'] as 'source_ref' | 'metadata_only',
        sourceRef: optionalString(item['source_ref']),
        retentionPolicyRef: String(item['retention_policy_ref']),
        lifecycleState: item['lifecycle_state'] as
          | 'active'
          | 'expired'
          | 'legal_hold'
          | 'superseded',
        expiresAt: optionalString(item['expires_at']),
        expiryReceiptRef: optionalString(item['expiry_receipt_ref']),
        legalHoldRef: optionalString(item['legal_hold_ref']),
        supersededByRef: optionalString(item['superseded_by_ref']),
      })),
      evidenceTransitions: evidence.map(item => ({
        evidenceRef: String(item['evidence_ref']),
        transition: item['transition'] as 'invalidated' | 'superseded',
        decisionRef: String(item['decision_ref']),
        replacementRef: optionalString(item['replacement_ref']),
      })),
      createdAt: String(row['created_at']),
    };
  }
}

export function createSqliteExternalChangeRecoveryGraphFixture(
  input: CreateSqliteExternalChangeRecoveryGraphFixtureInput,
): SqliteExternalChangeRecoveryGraphFixture {
  return new SqliteExternalChangeRecoveryGraphFixture(input);
}
