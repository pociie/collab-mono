import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import {
  DESIGN_DIRECTION_REFERENCE_ARTIFACT_VERSION,
  DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION,
  type DesignDirectionReference,
  type DesignDirectionReferenceArtifact,
  type DesignDirectionReferenceCommandResult,
} from './design-direction-reference-contracts.js';

export const DESIGN_DIRECTION_REFERENCE_ARTIFACT = 'design-direction-references.json';

const LOCK_RETRY_MS = 20;
const DEFAULT_LOCK_TIMEOUT_MS = 2_000;
const DEFAULT_STALE_LOCK_MS = 30_000;

export class DesignDirectionReferenceRevisionConflictError extends Error {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `design direction reference revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
    );
    this.name = 'DesignDirectionReferenceRevisionConflictError';
  }
}

export class DesignDirectionReferenceIdempotencyConflictError extends Error {
  constructor(readonly idempotencyKey: string) {
    super(`design direction reference idempotency conflict: ${idempotencyKey}`);
    this.name = 'DesignDirectionReferenceIdempotencyConflictError';
  }
}

export function emptyDesignDirectionReferenceArtifact(input: {
  appId: string;
  runId: string;
  now?: string;
}): DesignDirectionReferenceArtifact {
  return {
    schemaVersion: DESIGN_DIRECTION_REFERENCE_ARTIFACT_VERSION,
    appId: input.appId,
    runId: input.runId,
    revision: 0,
    generatedAt: input.now ?? new Date().toISOString(),
    references: [],
    idempotencyRecords: [],
    sourceApplyAllowed: false,
    notes: [
      'Direction references record immutable provider image selections only.',
      'Selection is not executable and does not approve or apply source changes.',
    ],
  };
}

export async function readDesignDirectionReferenceArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<DesignDirectionReferenceArtifact> {
  const path = artifactPath(input);
  try {
    const artifact = JSON.parse(await readFile(path, 'utf8')) as DesignDirectionReferenceArtifact;
    assertArtifact(artifact, input);
    return artifact;
  } catch (error) {
    if (isMissingFile(error)) return emptyDesignDirectionReferenceArtifact(input);
    throw error;
  }
}

export async function selectDesignDirectionReference(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  reference: DesignDirectionReference;
  fingerprintInput: unknown;
  notes?: string;
  now?: () => Date;
}): Promise<DesignDirectionReferenceCommandResult> {
  if (!input.idempotencyKey.trim()) {
    throw new Error('design direction reference idempotencyKey must not be empty');
  }
  assertReference(input.reference);
  const path = artifactPath(input);
  await mkdir(dirname(path), { recursive: true });

  return withArtifactLock(path, async () => {
    const current = await readDesignDirectionReferenceArtifact(input);
    const fingerprint = fingerprintReferenceCommand(input.fingerprintInput);
    const replay = current.idempotencyRecords.find(record => record.key === input.idempotencyKey);
    if (replay) {
      if (replay.fingerprint !== fingerprint) {
        throw new DesignDirectionReferenceIdempotencyConflictError(input.idempotencyKey);
      }
      const reference = current.references.find(candidate => candidate.id === replay.referenceId);
      if (!reference)
        throw new Error(`direction reference replay target missing: ${replay.referenceId}`);
      return {
        status: 'replayed',
        revision: current.revision,
        reference,
        sourceApplyAllowed: false,
      };
    }
    if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
      throw new DesignDirectionReferenceRevisionConflictError(
        input.expectedRevision,
        current.revision,
      );
    }
    const duplicate = current.references.find(
      reference =>
        reference.conceptSetId === input.reference.conceptSetId &&
        reference.imageConceptId === input.reference.imageConceptId &&
        reference.imageContentHash === input.reference.imageContentHash,
    );
    const timestamp = (input.now ?? (() => new Date()))().toISOString();
    const reference = duplicate ?? input.reference;
    const next: DesignDirectionReferenceArtifact = {
      ...current,
      revision: current.revision + 1,
      generatedAt: timestamp,
      references: duplicate ? current.references : [...current.references, reference],
      idempotencyRecords: [
        ...current.idempotencyRecords,
        {
          key: input.idempotencyKey,
          fingerprint,
          referenceId: reference.id,
          createdAt: timestamp,
        },
      ],
      notes: input.notes ? [...current.notes, input.notes] : current.notes,
    };
    await atomicWriteJson(path, next);
    return {
      status: 'committed',
      revision: next.revision,
      reference,
      sourceApplyAllowed: false,
    };
  });
}

export function fingerprintReferenceCommand(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex');
}

function assertArtifact(
  artifact: DesignDirectionReferenceArtifact,
  expected: { appId: string; runId: string },
) {
  if (
    artifact.schemaVersion !== DESIGN_DIRECTION_REFERENCE_ARTIFACT_VERSION ||
    artifact.appId !== expected.appId ||
    artifact.runId !== expected.runId ||
    !Number.isSafeInteger(artifact.revision) ||
    artifact.revision < 0 ||
    artifact.sourceApplyAllowed !== false ||
    !Array.isArray(artifact.references) ||
    !Array.isArray(artifact.idempotencyRecords)
  ) {
    throw new Error('invalid design direction reference artifact');
  }
  artifact.references.forEach(assertReference);
}

function assertReference(reference: DesignDirectionReference) {
  if (
    reference.schemaVersion !== DESIGN_DIRECTION_REFERENCE_SCHEMA_VERSION ||
    reference.status !== 'selected' ||
    reference.imageOrigin.kind !== 'provider' ||
    reference.executable !== false ||
    reference.sourceApplyAllowed !== false ||
    reference.approvalRequired !== true ||
    !reference.imageConceptId ||
    !/^sha256:[a-f0-9]{64}$/u.test(reference.imageContentHash) ||
    !Number.isSafeInteger(reference.conceptSetArtifactRevision) ||
    reference.conceptSetArtifactRevision < 1
  ) {
    throw new Error(`unsafe design direction reference: ${reference.id}`);
  }
}

function artifactPath(input: { workspaceRoot: string; runId: string }) {
  return resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_DIRECTION_REFERENCE_ARTIFACT,
  );
}

async function withArtifactLock<T>(path: string, action: () => Promise<T>): Promise<T> {
  const lockPath = `${path}.lock`;
  const deadline = Date.now() + DEFAULT_LOCK_TIMEOUT_MS;
  while (true) {
    try {
      const handle = await open(lockPath, 'wx');
      try {
        return await action();
      } finally {
        await handle.close();
        await unlink(lockPath).catch(() => undefined);
      }
    } catch (error) {
      if (!isAlreadyExists(error)) throw error;
      if (await isStaleLock(lockPath)) {
        await unlink(lockPath).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) throw new Error(`direction reference lock timeout: ${lockPath}`);
      await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS));
    }
  }
}

async function isStaleLock(path: string) {
  try {
    return Date.now() - (await stat(path)).mtimeMs > DEFAULT_STALE_LOCK_MS;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

async function atomicWriteJson(path: string, value: unknown) {
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);
    throw error;
  }
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, sortJson(item)]),
    );
  }
  return value;
}

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
}

function isAlreadyExists(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === 'EEXIST';
}
