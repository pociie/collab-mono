import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import {
  DEFAULT_DESIGN_EDITOR_RUN_ID,
  resolveDesignEditorRunArtifact,
  type DesignEditorAdapterContext,
} from './app-adapter.js';
import type {
  DesignConceptCommandResult,
  DesignConceptFollowUpContext,
  DesignConceptSet,
  DesignConceptSetArtifact,
} from './design-concept-contracts.js';

export const DESIGN_CONCEPT_SET_ARTIFACT = 'design-concept-sets.json';
export const DESIGN_CONCEPT_SET_SCHEMA_VERSION = 'design-editor/design-concept-sets/v1' as const;

const DEFAULT_LOCK_TIMEOUT_MS = 2_000;
const DEFAULT_STALE_LOCK_MS = 30_000;
const LOCK_RETRY_MS = 20;

export class DesignConceptRevisionConflictError extends Error {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `design concept revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
    );
    this.name = 'DesignConceptRevisionConflictError';
  }
}

export class DesignConceptIdempotencyConflictError extends Error {
  constructor(readonly idempotencyKey: string) {
    super(`design concept idempotency conflict: ${idempotencyKey}`);
    this.name = 'DesignConceptIdempotencyConflictError';
  }
}

export class DesignConceptLockTimeoutError extends Error {
  constructor(readonly lockPath: string) {
    super(`design concept artifact lock timed out: ${lockPath}`);
    this.name = 'DesignConceptLockTimeoutError';
  }
}

export function emptyDesignConceptSetArtifact(input: {
  appId: string;
  runId: string;
  now?: string;
}): DesignConceptSetArtifact {
  return {
    schemaVersion: DESIGN_CONCEPT_SET_SCHEMA_VERSION,
    appId: input.appId,
    runId: input.runId,
    revision: 0,
    generatedAt: input.now ?? new Date().toISOString(),
    sets: [],
    notes: [
      'Design concepts are preview/reference artifacts and do not apply source changes.',
      'Image concepts remain reference-only until an explicit safe conversion workflow exists.',
    ],
  };
}

export async function readDesignConceptSetArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<DesignConceptSetArtifact> {
  const artifactPath = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_CONCEPT_SET_ARTIFACT,
  );
  try {
    const artifact = JSON.parse(await readFile(artifactPath, 'utf8')) as DesignConceptSetArtifact;
    assertArtifact(artifact, input);
    return artifact;
  } catch (error) {
    if (isMissingFile(error)) {
      return emptyDesignConceptSetArtifact(input);
    }
    throw error;
  }
}

export async function commitDesignConceptSet(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  conceptSet: Omit<
    DesignConceptSet,
    'idempotencyKey' | 'planFingerprint' | 'createdAt' | 'updatedAt'
  > & {
    planFingerprint?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  lockTimeoutMs?: number;
  staleLockMs?: number;
  now?: () => Date;
}): Promise<DesignConceptCommandResult> {
  if (!input.idempotencyKey.trim()) {
    throw new Error('design concept idempotencyKey must not be empty');
  }

  const artifactPath = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_CONCEPT_SET_ARTIFACT,
  );
  await mkdir(dirname(artifactPath), { recursive: true });

  return withArtifactLock(
    artifactPath,
    async () => {
      const current = await readDesignConceptSetArtifact(input);
      const planFingerprint =
        input.conceptSet.planFingerprint ?? fingerprintConceptPlan(input.conceptSet);
      const existing = current.sets.find(set => set.idempotencyKey === input.idempotencyKey);

      if (existing) {
        if (existing.planFingerprint !== planFingerprint) {
          throw new DesignConceptIdempotencyConflictError(input.idempotencyKey);
        }
        return {
          status: 'replayed',
          revision: current.revision,
          conceptSet: existing,
        };
      }

      if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
        throw new DesignConceptRevisionConflictError(input.expectedRevision, current.revision);
      }

      const timestamp = (input.now ?? (() => new Date()))().toISOString();
      const conceptSet: DesignConceptSet = {
        ...input.conceptSet,
        idempotencyKey: input.idempotencyKey,
        planFingerprint,
        createdAt: input.conceptSet.createdAt ?? timestamp,
        updatedAt: input.conceptSet.updatedAt ?? timestamp,
      };
      const next: DesignConceptSetArtifact = {
        ...current,
        generatedAt: timestamp,
        revision: current.revision + 1,
        sets: [...current.sets, conceptSet],
      };
      await atomicWriteJson(artifactPath, next);
      return {
        status: 'committed',
        revision: next.revision,
        conceptSet,
      };
    },
    {
      timeoutMs: input.lockTimeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS,
      staleLockMs: input.staleLockMs ?? DEFAULT_STALE_LOCK_MS,
    },
  );
}

export function designConceptStoreContext(
  context: DesignEditorAdapterContext,
  workspaceRoot: string,
  appId: string,
) {
  return {
    workspaceRoot,
    runId: context.runId ?? DEFAULT_DESIGN_EDITOR_RUN_ID,
    appId,
  };
}

export function fingerprintConceptPlan(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex');
}

export function assertDesignConceptFollowUpContext(
  artifact: DesignConceptSetArtifact,
  followUp: DesignConceptFollowUpContext,
  options: { requireCurrentArtifactRevision?: boolean } = {},
) {
  if (
    options.requireCurrentArtifactRevision !== false &&
    followUp.parentArtifactRevision !== artifact.revision
  ) {
    throw new Error(
      `stale design concept follow-up revision: expected ${artifact.revision}, received ${followUp.parentArtifactRevision}`,
    );
  }
  const parent = artifact.sets.find(set => set.id === followUp.parentConceptSetId);
  if (!parent || parent.planFingerprint !== followUp.parentPlanFingerprint) {
    throw new Error('design concept follow-up parent identity mismatch');
  }

  const lineage: DesignConceptSet[] = [];
  const byId = new Map(artifact.sets.map(set => [set.id, set] as const));
  const visited = new Set<string>();
  let current: DesignConceptSet | undefined = parent;
  while (current) {
    if (visited.has(current.id)) {
      throw new Error('design concept follow-up lineage cycle');
    }
    visited.add(current.id);
    lineage.unshift(current);
    const parentId = current.followUp?.parentConceptSetId;
    if (!parentId) break;
    const ancestor = byId.get(parentId);
    if (!ancestor || ancestor.planFingerprint !== current.followUp?.parentPlanFingerprint) {
      throw new Error('design concept follow-up lineage identity mismatch');
    }
    current = ancestor;
  }

  const directions = lineage.flatMap(set => set.directions);
  const directionIds = [...new Set(directions.map(direction => direction.id))];
  const excludedIds = [...new Set(followUp.excludedDirectionIds)];
  if (
    excludedIds.length !== followUp.excludedDirectionIds.length ||
    !exactStringSet(excludedIds, directionIds)
  ) {
    throw new Error('design concept follow-up excluded directions are not the exact lineage set');
  }

  if (followUp.mode === 'more-from-concept') {
    if (!followUp.selectedConcept || !followUp.selectedDirection) {
      throw new Error('more-from-concept requires an exact selected concept and direction');
    }
    const storedDirection = directions.find(
      direction => direction.id === followUp.selectedDirection?.id,
    );
    if (
      !storedDirection ||
      fingerprintConceptPlan(storedDirection) !== fingerprintConceptPlan(followUp.selectedDirection)
    ) {
      throw new Error('design concept follow-up selected direction mismatch');
    }
    if (followUp.selectedConcept.directionId !== storedDirection.id) {
      throw new Error('design concept follow-up selected concept direction mismatch');
    }

    if (followUp.selectedConcept.kind === 'image-concept') {
      const concept = lineage
        .flatMap(set => set.imageConcepts)
        .find(candidate => candidate.id === followUp.selectedConcept?.id);
      const reference = followUp.selectedConcept.imageReference;
      if (
        !concept ||
        concept.origin.kind !== 'provider' ||
        !reference ||
        concept.artifactRef !== reference.artifactRef ||
        concept.contentHash !== reference.contentHash ||
        concept.origin.promptProfileVersion !== reference.promptProfileVersion ||
        concept.generationPrompt?.promptHash !== reference.promptHash
      ) {
        throw new Error('design concept follow-up image reference mismatch');
      }
    } else {
      if (followUp.selectedConcept.imageReference) {
        throw new Error('non-image follow-up concept cannot carry an image reference');
      }
      if (
        followUp.selectedConcept.kind === 'executable' &&
        !lineage.some(set => set.executableVariantIds.includes(followUp.selectedConcept!.id))
      ) {
        throw new Error('design concept follow-up executable variant mismatch');
      }
    }
  } else if (followUp.selectedConcept || followUp.selectedDirection) {
    throw new Error('more-directions follow-up cannot pin a selected concept');
  }
}

function exactStringSet(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every(value => rightSet.has(value));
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

async function withArtifactLock<T>(
  artifactPath: string,
  action: () => Promise<T>,
  options: { timeoutMs: number; staleLockMs: number },
): Promise<T> {
  const lockPath = `${artifactPath}.lock`;
  const deadline = Date.now() + options.timeoutMs;

  while (true) {
    try {
      const handle = await open(lockPath, 'wx');
      try {
        await handle.writeFile(
          JSON.stringify({ pid: process.pid, acquiredAt: new Date().toISOString() }),
          'utf8',
        );
        return await action();
      } finally {
        await handle.close();
        await unlink(lockPath).catch(() => undefined);
      }
    } catch (error) {
      if (!isAlreadyExists(error)) throw error;
      if (await isStaleLock(lockPath, options.staleLockMs)) {
        await unlink(lockPath).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) {
        throw new DesignConceptLockTimeoutError(lockPath);
      }
      await delay(LOCK_RETRY_MS);
    }
  }
}

async function isStaleLock(path: string, staleLockMs: number) {
  try {
    return Date.now() - (await stat(path)).mtimeMs > staleLockMs;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

function assertArtifact(
  artifact: DesignConceptSetArtifact,
  expected: { appId: string; runId: string },
) {
  if (artifact.schemaVersion !== DESIGN_CONCEPT_SET_SCHEMA_VERSION) {
    throw new Error(`unsupported design concept artifact schema: ${artifact.schemaVersion}`);
  }
  if (artifact.appId !== expected.appId || artifact.runId !== expected.runId) {
    throw new Error(
      `design concept artifact identity mismatch: ${artifact.appId}/${artifact.runId}`,
    );
  }
  if (!Number.isSafeInteger(artifact.revision) || artifact.revision < 0) {
    throw new Error(`invalid design concept artifact revision: ${artifact.revision}`);
  }
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function delay(milliseconds: number) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
}

function isAlreadyExists(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'EEXIST';
}
