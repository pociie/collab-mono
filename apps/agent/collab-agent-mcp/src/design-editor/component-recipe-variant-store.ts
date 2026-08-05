import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import {
  COMPONENT_RECIPE_SAFETY_PROFILE_VERSION,
  COMPONENT_RECIPE_VARIANT_ARTIFACT_VERSION,
  COMPONENT_RECIPE_VARIANT_VERSION,
  type ComponentRecipeVariant,
  type ComponentRecipeVariantArtifact,
  type ComponentRecipeVariantCommandResult,
} from './component-recipe-contracts.js';

export const COMPONENT_RECIPE_VARIANT_ARTIFACT = 'component-recipe-variants.json';

const DEFAULT_LOCK_TIMEOUT_MS = 2_000;
const DEFAULT_STALE_LOCK_MS = 30_000;
const LOCK_RETRY_MS = 20;

export class ComponentRecipeRevisionConflictError extends Error {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `component recipe revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
    );
    this.name = 'ComponentRecipeRevisionConflictError';
  }
}

export class ComponentRecipeIdempotencyConflictError extends Error {
  constructor(readonly idempotencyKey: string) {
    super(`component recipe idempotency conflict: ${idempotencyKey}`);
    this.name = 'ComponentRecipeIdempotencyConflictError';
  }
}

export class ComponentRecipeLockTimeoutError extends Error {
  constructor(readonly lockPath: string) {
    super(`component recipe artifact lock timed out: ${lockPath}`);
    this.name = 'ComponentRecipeLockTimeoutError';
  }
}

export function emptyComponentRecipeVariantArtifact(input: {
  appId: string;
  runId: string;
  now?: string;
}): ComponentRecipeVariantArtifact {
  return {
    schemaVersion: COMPONENT_RECIPE_VARIANT_ARTIFACT_VERSION,
    appId: input.appId,
    runId: input.runId,
    revision: 0,
    generatedAt: input.now ?? new Date().toISOString(),
    variants: [],
    idempotencyRecords: [],
    sourceApplyAllowed: false,
    notes: [
      'Component recipe variants are reversible preview proposals and do not apply source changes.',
      'Image references are not executable until a separate registry-backed conversion succeeds.',
    ],
  };
}

export async function readComponentRecipeVariantArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<ComponentRecipeVariantArtifact> {
  const path = artifactPath(input);
  try {
    const artifact = JSON.parse(await readFile(path, 'utf8')) as ComponentRecipeVariantArtifact;
    assertArtifact(artifact, input);
    return artifact;
  } catch (error) {
    if (isMissingFile(error)) return emptyComponentRecipeVariantArtifact(input);
    throw error;
  }
}

export async function commitComponentRecipeVariants(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  operation: 'generate-direct' | 'convert-image-reference';
  variants: readonly ComponentRecipeVariant[];
  fingerprintInput: unknown;
  notes?: string;
  lockTimeoutMs?: number;
  staleLockMs?: number;
  now?: () => Date;
}): Promise<ComponentRecipeVariantCommandResult> {
  if (input.variants.length === 0) {
    throw new Error('component recipe commit requires at least one compiled variant');
  }
  return mutateArtifact({
    ...input,
    mutate(current) {
      const existingIds = new Set(current.variants.map(variant => variant.id));
      const duplicate = input.variants.find(variant => existingIds.has(variant.id));
      if (duplicate) throw new Error(`duplicate component recipe variant id: ${duplicate.id}`);
      return [...current.variants, ...input.variants];
    },
  });
}

export async function discardComponentRecipeVariant(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  variantId: string;
  fingerprintInput: unknown;
  notes?: string;
  lockTimeoutMs?: number;
  staleLockMs?: number;
  now?: () => Date;
}): Promise<ComponentRecipeVariantCommandResult> {
  return mutateArtifact({
    ...input,
    operation: 'discard',
    mutate(current) {
      const existing = current.variants.find(variant => variant.id === input.variantId);
      if (!existing) {
        throw new Error(`component recipe variant not found: ${input.variantId}`);
      }
      return current.variants.map(variant =>
        variant.id === input.variantId ? { ...variant, status: 'discarded' as const } : variant,
      );
    },
  });
}

export async function selectComponentRecipeVariant(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  variantId: string;
  fingerprintInput: unknown;
  notes?: string;
  lockTimeoutMs?: number;
  staleLockMs?: number;
  now?: () => Date;
}): Promise<ComponentRecipeVariantCommandResult> {
  return mutateArtifact({
    ...input,
    operation: 'select',
    mutate(current) {
      const existing = current.variants.find(variant => variant.id === input.variantId);
      if (!existing) {
        throw new Error(`component recipe variant not found: ${input.variantId}`);
      }
      if (existing.status === 'discarded') {
        throw new Error(
          `discarded component recipe variant cannot be selected: ${input.variantId}`,
        );
      }
      return current.variants.map(variant =>
        variant.id === input.variantId ? { ...variant, status: 'selected' as const } : variant,
      );
    },
  });
}

export function fingerprintComponentRecipeCommand(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex');
}

export async function replayComponentRecipeCommand(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  idempotencyKey: string;
  operation: 'generate-direct' | 'convert-image-reference' | 'select' | 'discard';
  fingerprintInput: unknown;
}): Promise<ComponentRecipeVariantCommandResult | undefined> {
  const current = await readComponentRecipeVariantArtifact(input);
  const fingerprint = fingerprintComponentRecipeCommand({
    operation: input.operation,
    input: input.fingerprintInput,
  });
  const replay = current.idempotencyRecords.find(record => record.key === input.idempotencyKey);
  if (!replay) return undefined;
  if (replay.fingerprint !== fingerprint || replay.operation !== input.operation) {
    throw new ComponentRecipeIdempotencyConflictError(input.idempotencyKey);
  }
  return {
    status: 'replayed',
    operation: replay.operation,
    revision: current.revision,
    variants: current.variants.filter(variant => replay.variantIds.includes(variant.id)),
    sourceApplyAllowed: false,
  };
}

async function mutateArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  expectedRevision?: number;
  idempotencyKey: string;
  operation: 'generate-direct' | 'convert-image-reference' | 'select' | 'discard';
  fingerprintInput: unknown;
  notes?: string;
  lockTimeoutMs?: number;
  staleLockMs?: number;
  now?: () => Date;
  mutate(current: ComponentRecipeVariantArtifact): ComponentRecipeVariant[];
}): Promise<ComponentRecipeVariantCommandResult> {
  if (!input.idempotencyKey.trim()) {
    throw new Error('component recipe idempotencyKey must not be empty');
  }
  const path = artifactPath(input);
  await mkdir(dirname(path), { recursive: true });

  return withArtifactLock(
    path,
    async () => {
      const current = await readComponentRecipeVariantArtifact(input);
      const fingerprint = fingerprintComponentRecipeCommand({
        operation: input.operation,
        input: input.fingerprintInput,
      });
      const replay = current.idempotencyRecords.find(record => record.key === input.idempotencyKey);
      if (replay) {
        if (replay.fingerprint !== fingerprint || replay.operation !== input.operation) {
          throw new ComponentRecipeIdempotencyConflictError(input.idempotencyKey);
        }
        return {
          status: 'replayed',
          operation: replay.operation,
          revision: current.revision,
          variants: current.variants.filter(variant => replay.variantIds.includes(variant.id)),
          sourceApplyAllowed: false,
        };
      }
      if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
        throw new ComponentRecipeRevisionConflictError(input.expectedRevision, current.revision);
      }

      const timestamp = (input.now ?? (() => new Date()))().toISOString();
      const variants = input.mutate(current);
      variants.forEach(assertVariant);
      const affectedVariants =
        input.operation === 'discard' || input.operation === 'select'
          ? variants.filter(variant =>
              current.variants.some(
                previous => previous.id === variant.id && previous.status !== variant.status,
              ),
            )
          : variants.filter(
              variant => !current.variants.some(previous => previous.id === variant.id),
            );
      const next: ComponentRecipeVariantArtifact = {
        ...current,
        revision: current.revision + 1,
        generatedAt: timestamp,
        variants,
        idempotencyRecords: [
          ...current.idempotencyRecords,
          {
            key: input.idempotencyKey,
            fingerprint,
            operation: input.operation,
            variantIds: affectedVariants.map(variant => variant.id),
            createdAt: timestamp,
          },
        ],
        notes: input.notes ? [...current.notes, input.notes] : current.notes,
      };
      await atomicWriteJson(path, next);
      return {
        status: 'committed',
        operation: input.operation,
        revision: next.revision,
        variants: affectedVariants,
        sourceApplyAllowed: false,
      };
    },
    {
      timeoutMs: input.lockTimeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS,
      staleLockMs: input.staleLockMs ?? DEFAULT_STALE_LOCK_MS,
    },
  );
}

function assertArtifact(
  artifact: ComponentRecipeVariantArtifact,
  expected: { appId: string; runId: string },
) {
  if (artifact.schemaVersion !== COMPONENT_RECIPE_VARIANT_ARTIFACT_VERSION) {
    throw new Error(`unsupported component recipe artifact schema: ${artifact.schemaVersion}`);
  }
  if (artifact.appId !== expected.appId || artifact.runId !== expected.runId) {
    throw new Error(`component recipe artifact identity mismatch`);
  }
  if (
    !Number.isSafeInteger(artifact.revision) ||
    artifact.revision < 0 ||
    artifact.sourceApplyAllowed !== false ||
    !Array.isArray(artifact.variants) ||
    !Array.isArray(artifact.idempotencyRecords)
  ) {
    throw new Error('invalid component recipe artifact');
  }
  const ids = new Set<string>();
  for (const variant of artifact.variants) {
    assertVariant(variant);
    if (ids.has(variant.id))
      throw new Error(`duplicate component recipe variant id: ${variant.id}`);
    ids.add(variant.id);
  }
}

function assertVariant(variant: ComponentRecipeVariant) {
  if (
    variant.schemaVersion !== COMPONENT_RECIPE_VARIANT_VERSION ||
    variant.kind !== 'component-recipe' ||
    variant.sourceApplyAllowed !== false ||
    variant.approvalRequired !== true ||
    variant.preservesRuntimeData !== true ||
    variant.validation.profileVersion !== COMPONENT_RECIPE_SAFETY_PROFILE_VERSION ||
    variant.validation.recipeId !== variant.recipeRef.recipeId ||
    variant.validation.recipeRevision !== variant.recipeRef.recipeRevision ||
    variant.validation.recipeHash !== variant.recipeRef.recipeHash ||
    variant.validation.registryVersion !== variant.recipeRef.registryVersion ||
    variant.validation.manifestHash !== variant.recipeRef.manifestHash ||
    variant.validation.targetNodeId !== variant.targetNodeId ||
    variant.validation.targetSelector !== variant.targetSelector ||
    variant.validation.rendererId !== variant.recipeRef.rendererId ||
    variant.validation.placementCapability !== variant.recipeRef.placementCapability ||
    variant.validation.dataBindingId !== variant.recipeRef.dataBinding.id ||
    variant.validation.dataBindingSchemaVersion !== variant.recipeRef.dataBinding.schemaVersion ||
    variant.validation.dataBindingSchemaHash !== variant.recipeRef.dataBinding.schemaHash ||
    Object.hasOwn(variant, 'operations')
  ) {
    throw new Error(`unsafe component recipe variant: ${variant.id}`);
  }
}

function artifactPath(input: { workspaceRoot: string; runId: string }) {
  return resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    COMPONENT_RECIPE_VARIANT_ARTIFACT,
  );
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
      if (Date.now() >= deadline) throw new ComponentRecipeLockTimeoutError(lockPath);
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
