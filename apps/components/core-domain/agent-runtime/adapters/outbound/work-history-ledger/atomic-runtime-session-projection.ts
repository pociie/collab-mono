import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join } from 'node:path';
import type {
  RuntimeSessionProjectionCursor,
  RuntimeSessionProjectionPort,
  RuntimeSessionProjectionRebuildReceipt,
} from '../../../application/ports/outbound/runtime-session-projection-port.js';
import type { SqliteWorkHistoryLedger } from './sqlite-work-history-ledger.js';

const PROJECTION_NAME = 'work_history';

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

function digest(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function safeSegment(value: string, field: string): string {
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    throw new Error(`${field}_has_invalid_encoding`);
  }
  if (
    !decoded ||
    decoded === '.' ||
    decoded === '..' ||
    decoded.includes('/') ||
    decoded.includes('\\') ||
    decoded.includes('\0') ||
    isAbsolute(decoded)
  ) {
    throw new Error(`${field}_is_not_a_safe_path_segment`);
  }
  return encodeURIComponent(decoded);
}

function assertNoSymlink(path: string): void {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) {
    throw new Error('projection_symlink_escape_rejected');
  }
}

function ensureDirectory(path: string): void {
  assertNoSymlink(path);
  mkdirSync(path, { recursive: true });
  assertNoSymlink(path);
}

function fsyncPath(path: string): void {
  const descriptor = openSync(path, 'r');
  try {
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

function writeDurable(path: string, contents: string): string {
  writeFileSync(path, contents, { flag: 'wx', mode: 0o600 });
  fsyncPath(path);
  const verified = readFileSync(path);
  const expectedDigest = digest(contents);
  if (digest(verified) !== expectedDigest) throw new Error('projection_digest_verification_failed');
  return expectedDigest;
}

function readRegularFile(path: string): Buffer | undefined {
  try {
    const stat = lstatSync(path);
    if (stat.isSymbolicLink() || !stat.isFile()) return undefined;
    return readFileSync(path);
  } catch {
    return undefined;
  }
}

function assertReplaceablePointer(path: string): void {
  try {
    const pointerStat = lstatSync(path);
    if (pointerStat.isSymbolicLink() || !pointerStat.isFile()) {
      throw new Error('projection_pointer_is_not_a_regular_file');
    }
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) {
      throw error;
    }
  }
}

interface ProjectionPointer {
  readonly generationId: string;
  readonly manifestDigest: string;
  readonly generationDigest: string;
  readonly sessionRevision: number;
  readonly eventOffset: number;
}

interface VerifiedProjectionPointer {
  readonly value: ProjectionPointer;
  readonly pointerDigest: string;
}

interface ProjectionManifest {
  readonly schemaVersion: 'collab-runtime-session-projection/v4';
  readonly generationId: string;
  readonly generationDigest: string;
  readonly sessionId: string;
  readonly sessionRevision: number;
  readonly eventOffset: number;
  readonly files: Readonly<Record<string, string>>;
}

function readPointer(path: string): VerifiedProjectionPointer | undefined {
  try {
    const bytes = readRegularFile(path);
    if (!bytes) return undefined;
    const parsed = JSON.parse(bytes.toString('utf8')) as Partial<ProjectionPointer>;
    if (
      Object.keys(parsed).sort().join('\n') !==
        ['eventOffset', 'generationDigest', 'generationId', 'manifestDigest', 'sessionRevision']
          .sort()
          .join('\n') ||
      typeof parsed.generationId !== 'string' ||
      safeSegment(parsed.generationId, 'generation_id') !== parsed.generationId ||
      typeof parsed.manifestDigest !== 'string' ||
      !/^[a-f0-9]{64}$/.test(parsed.manifestDigest) ||
      typeof parsed.generationDigest !== 'string' ||
      !/^[a-f0-9]{64}$/.test(parsed.generationDigest) ||
      typeof parsed.sessionRevision !== 'number' ||
      !Number.isSafeInteger(parsed.sessionRevision) ||
      parsed.sessionRevision < 0 ||
      typeof parsed.eventOffset !== 'number' ||
      !Number.isSafeInteger(parsed.eventOffset) ||
      parsed.eventOffset < 0
    ) {
      return undefined;
    }
    return { value: parsed as ProjectionPointer, pointerDigest: digest(bytes) };
  } catch {
    return undefined;
  }
}

function verifyGeneration(input: {
  readonly generationDirectory: string;
  readonly pointer: ProjectionPointer;
  readonly sessionId: string;
}): boolean {
  try {
    const generationStat = lstatSync(input.generationDirectory);
    if (generationStat.isSymbolicLink() || !generationStat.isDirectory()) return false;
    const manifestBytes = readRegularFile(join(input.generationDirectory, 'manifest.json'));
    if (!manifestBytes || digest(manifestBytes) !== input.pointer.manifestDigest) return false;
    const manifest = JSON.parse(manifestBytes.toString('utf8')) as Partial<ProjectionManifest>;
    if (
      Object.keys(manifest).sort().join('\n') !==
        [
          'eventOffset',
          'files',
          'generationDigest',
          'generationId',
          'schemaVersion',
          'sessionId',
          'sessionRevision',
        ]
          .sort()
          .join('\n') ||
      manifest.schemaVersion !== 'collab-runtime-session-projection/v4' ||
      manifest.generationId !== input.pointer.generationId ||
      manifest.generationDigest !== input.pointer.generationDigest ||
      manifest.sessionId !== input.sessionId ||
      manifest.sessionRevision !== input.pointer.sessionRevision ||
      manifest.eventOffset !== input.pointer.eventOffset ||
      !manifest.files ||
      typeof manifest.files !== 'object'
    ) {
      return false;
    }
    const expectedFiles = ['checkpoints.json', 'current.json', 'events.jsonl'];
    if (
      Object.keys(manifest.files).sort().join('\n') !== expectedFiles.sort().join('\n') ||
      expectedFiles.some(name => !/^[a-f0-9]{64}$/.test(manifest.files?.[name] ?? ''))
    ) {
      return false;
    }
    const calculatedGenerationDigest = digest(
      stableJson({
        eventOffset: manifest.eventOffset,
        files: manifest.files,
        generationId: manifest.generationId,
        sessionId: manifest.sessionId,
        sessionRevision: manifest.sessionRevision,
      }),
    );
    if (calculatedGenerationDigest !== manifest.generationDigest) return false;
    const directoryEntries = readdirSync(input.generationDirectory).sort();
    if (directoryEntries.join('\n') !== [...expectedFiles, 'manifest.json'].sort().join('\n')) {
      return false;
    }
    return expectedFiles.every(name => {
      const bytes = readRegularFile(join(input.generationDirectory, name));
      return Boolean(bytes && digest(bytes) === manifest.files?.[name]);
    });
  } catch {
    return false;
  }
}

export interface CreateAtomicRuntimeSessionProjectionInput {
  readonly memoryRoot: string;
  readonly ledger: SqliteWorkHistoryLedger;
  readonly generationId?: () => string;
  readonly failpoint?: (point: RuntimeSessionProjectionFailpoint) => void;
}

export type RuntimeSessionProjectionFailpoint =
  | 'projection:after_snapshot'
  | 'projection:after_directories'
  | 'projection:after_files'
  | 'projection:after_manifest'
  | 'projection:after_generation_publish'
  | 'projection:before_pointer_publish'
  | 'projection:after_pointer_publish'
  | 'projection:before_cursor_reconcile'
  | 'projection:after_cursor_reconcile';

export class AtomicRuntimeSessionProjection implements RuntimeSessionProjectionPort {
  constructor(private readonly input: CreateAtomicRuntimeSessionProjectionInput) {}

  async inspectCursor(sessionId: string): Promise<RuntimeSessionProjectionCursor> {
    const encodedSessionId = safeSegment(sessionId, 'session_id');
    const cursor = this.input.ledger.cursor(sessionId);
    if (!cursor) {
      return {
        sessionId,
        projectionName: PROJECTION_NAME,
        state: 'rebuild_required',
        sessionRevision: 0,
        eventOffset: 0,
      };
    }
    const sessionRoot = join(this.input.memoryRoot, 'sessions', encodedSessionId);
    const generationsRoot = join(sessionRoot, 'generations');
    try {
      assertNoSymlink(this.input.memoryRoot);
      assertNoSymlink(join(this.input.memoryRoot, 'sessions'));
      assertNoSymlink(sessionRoot);
      assertNoSymlink(generationsRoot);
    } catch {
      return {
        sessionId,
        projectionName: PROJECTION_NAME,
        state: 'stale',
        sessionRevision: Number(cursor['session_revision']),
        eventOffset: Number(cursor['event_offset']),
      };
    }
    const pointer = readPointer(join(sessionRoot, 'current-generation.json'));
    const generationVerified = pointer
      ? verifyGeneration({
          generationDirectory: join(
            sessionRoot,
            'generations',
            safeSegment(pointer.value.generationId, 'generation_id'),
          ),
          pointer: pointer.value,
          sessionId,
        })
      : false;
    const cursorMatchesPointer =
      generationVerified &&
      pointer?.value.generationId === cursor['generation_id'] &&
      pointer?.value.manifestDigest === cursor['manifest_digest'] &&
      pointer?.value.generationDigest === cursor['generation_digest'] &&
      pointer?.pointerDigest === cursor['pointer_digest'] &&
      pointer?.value.sessionRevision === Number(cursor['session_revision']) &&
      pointer?.value.eventOffset === Number(cursor['event_offset']);
    const storedState = String(cursor['state']) as RuntimeSessionProjectionCursor['state'];
    return {
      sessionId,
      projectionName: PROJECTION_NAME,
      state: cursorMatchesPointer ? storedState : 'stale',
      sessionRevision: Number(cursor['session_revision']),
      eventOffset: Number(cursor['event_offset']),
      generationId: cursor['generation_id'] == null ? undefined : String(cursor['generation_id']),
      manifestDigest:
        cursor['manifest_digest'] == null ? undefined : String(cursor['manifest_digest']),
      generationDigest:
        cursor['generation_digest'] == null ? undefined : String(cursor['generation_digest']),
      pointerDigest:
        cursor['pointer_digest'] == null ? undefined : String(cursor['pointer_digest']),
      lastError: cursor['last_error'] == null ? undefined : String(cursor['last_error']),
    };
  }

  async rebuild(sessionId: string): Promise<RuntimeSessionProjectionRebuildReceipt> {
    let stagingDirectory: string | undefined;
    let temporaryPointer: string | undefined;
    try {
      const encodedSessionId = safeSegment(sessionId, 'session_id');
      const generationId = safeSegment(
        this.input.generationId?.() ?? `generation-${randomUUID()}`,
        'generation_id',
      );
      const snapshot = await this.input.ledger.readProjectionSnapshot(sessionId);
      if (!snapshot) {
        return {
          state: 'rebuild_failed',
          sessionId,
          sessionRevision: 0,
          eventOffset: 0,
          orphanPaths: [],
          reason: 'unknown_session',
        };
      }
      this.input.failpoint?.('projection:after_snapshot');
      const sessionsRoot = join(this.input.memoryRoot, 'sessions');
      const sessionRoot = join(sessionsRoot, encodedSessionId);
      const generationsRoot = join(sessionRoot, 'generations');
      for (const path of [this.input.memoryRoot, sessionsRoot, sessionRoot, generationsRoot]) {
        ensureDirectory(path);
      }
      this.input.failpoint?.('projection:after_directories');

      stagingDirectory = join(generationsRoot, `.staging-${generationId}`);
      if (existsSync(stagingDirectory)) throw new Error('projection_generation_collision');
      mkdirSync(stagingDirectory, { mode: 0o700 });

      const eventsBody = snapshot.events.map(event => stableJson(event)).join('\n');
      const checkpointBody = stableJson(snapshot.checkpoints);
      const currentBody = stableJson({
        sessionId,
        sessionRevision: snapshot.sessionRevision,
        lastEventOffset: snapshot.lastEventOffset,
        checkpointCount: snapshot.checkpoints.length,
      });
      const fileDigests = {
        'checkpoints.json': writeDurable(
          join(stagingDirectory, 'checkpoints.json'),
          `${checkpointBody}\n`,
        ),
        'current.json': writeDurable(join(stagingDirectory, 'current.json'), `${currentBody}\n`),
        'events.jsonl': writeDurable(
          join(stagingDirectory, 'events.jsonl'),
          eventsBody ? `${eventsBody}\n` : '',
        ),
      };
      this.input.failpoint?.('projection:after_files');
      const manifest = {
        schemaVersion: 'collab-runtime-session-projection/v4',
        generationId,
        sessionId,
        sessionRevision: snapshot.sessionRevision,
        eventOffset: snapshot.lastEventOffset,
        files: fileDigests,
      };
      const generationDigest = digest(
        stableJson({
          eventOffset: manifest.eventOffset,
          files: manifest.files,
          generationId: manifest.generationId,
          sessionId: manifest.sessionId,
          sessionRevision: manifest.sessionRevision,
        }),
      );
      const manifestWithDigest = { ...manifest, generationDigest };
      const manifestBody = `${stableJson(manifestWithDigest)}\n`;
      const manifestDigest = writeDurable(join(stagingDirectory, 'manifest.json'), manifestBody);
      fsyncPath(stagingDirectory);
      this.input.failpoint?.('projection:after_manifest');

      const generationDirectory = join(generationsRoot, generationId);
      if (existsSync(generationDirectory)) throw new Error('projection_generation_collision');
      renameSync(stagingDirectory, generationDirectory);
      stagingDirectory = undefined;
      fsyncPath(generationsRoot);
      this.input.failpoint?.('projection:after_generation_publish');

      const pointer: ProjectionPointer = {
        generationId,
        manifestDigest,
        generationDigest,
        sessionRevision: snapshot.sessionRevision,
        eventOffset: snapshot.lastEventOffset,
      };
      if (!verifyGeneration({ generationDirectory, pointer, sessionId })) {
        throw new Error('projection_generation_verification_failed');
      }
      const pointerPath = join(sessionRoot, 'current-generation.json');
      assertReplaceablePointer(pointerPath);
      temporaryPointer = join(sessionRoot, `.current-generation.${randomUUID()}.tmp`);
      const pointerBody = `${stableJson(pointer)}\n`;
      const pointerDigest = writeDurable(temporaryPointer, pointerBody);
      this.input.failpoint?.('projection:before_pointer_publish');
      assertReplaceablePointer(pointerPath);
      renameSync(temporaryPointer, pointerPath);
      temporaryPointer = undefined;
      fsyncPath(sessionRoot);
      this.input.failpoint?.('projection:after_pointer_publish');

      this.input.failpoint?.('projection:before_cursor_reconcile');
      const accepted = this.input.ledger.compareAndSetProjectionFresh({
        sessionId,
        sessionRevision: snapshot.sessionRevision,
        eventOffset: snapshot.lastEventOffset,
        generationId,
        manifestDigest,
        generationDigest,
        pointerDigest,
      });
      this.input.failpoint?.('projection:after_cursor_reconcile');
      const orphanPaths = await this.reportOrphans(sessionId);
      if (accepted && orphanPaths.length > 0) {
        this.input.ledger.markProjectionOrphanReview(sessionId);
      }
      return {
        state: accepted ? (orphanPaths.length > 0 ? 'orphan_review_required' : 'fresh') : 'stale',
        sessionId,
        generationId,
        manifestDigest,
        sessionRevision: snapshot.sessionRevision,
        eventOffset: snapshot.lastEventOffset,
        orphanPaths,
        reason: accepted ? undefined : 'canonical_cursor_changed_during_rebuild',
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'projection_rebuild_failed';
      try {
        this.input.ledger.markProjectionFailed(sessionId, reason);
      } catch {
        // The canonical store may not contain the requested session.
      }
      return {
        state: 'rebuild_failed',
        sessionId,
        sessionRevision: 0,
        eventOffset: 0,
        orphanPaths: [],
        reason,
      };
    } finally {
      if (stagingDirectory && existsSync(stagingDirectory)) {
        rmSync(stagingDirectory, { recursive: true, force: true });
      }
      if (temporaryPointer && existsSync(temporaryPointer)) {
        rmSync(temporaryPointer, { force: true });
      }
    }
  }

  async reportOrphans(sessionId: string): Promise<readonly string[]> {
    const encodedSessionId = safeSegment(sessionId, 'session_id');
    const sessionRoot = join(this.input.memoryRoot, 'sessions', encodedSessionId);
    const generationsRoot = join(sessionRoot, 'generations');
    if (!existsSync(sessionRoot)) return [];
    assertNoSymlink(sessionRoot);
    const pointer = readPointer(join(sessionRoot, 'current-generation.json'));
    const orphans: string[] = [];
    for (const entry of readdirSync(sessionRoot, { withFileTypes: true })) {
      if (entry.name !== 'generations' && entry.name !== 'current-generation.json') {
        orphans.push(entry.name);
      }
    }
    if (existsSync(generationsRoot)) {
      assertNoSymlink(generationsRoot);
      for (const entry of readdirSync(generationsRoot, { withFileTypes: true })) {
        if (entry.isSymbolicLink()) {
          orphans.push(`generations/${entry.name}`);
        } else if (entry.name !== pointer?.value.generationId) {
          orphans.push(`generations/${entry.name}`);
        }
      }
    }
    return orphans.sort();
  }
}
