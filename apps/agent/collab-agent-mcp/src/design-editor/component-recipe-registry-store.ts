import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import {
  COMPONENT_RECIPE_REGISTRY_PUBLICATION_VERSION,
  type ComponentRecipeRegistryManifest,
  type ComponentRecipeRegistryPin,
  type ComponentRecipeRegistryPublicationArtifact,
  type ComponentRecipeRegistryPublicationResult,
} from './component-recipe-contracts.js';
import {
  fingerprintComponentRecipeRegistryManifest,
  validateComponentRecipeRegistryPin,
} from './component-recipe-proposal-compiler.js';

export const COMPONENT_RECIPE_REGISTRY_ARTIFACT = 'component-recipe-registry-manifest.json';

const LOCK_RETRY_MS = 20;

export function emptyComponentRecipeRegistryPublication(input: {
  appId: string;
  runId: string;
  now?: string;
}): ComponentRecipeRegistryPublicationArtifact {
  return {
    schemaVersion: COMPONENT_RECIPE_REGISTRY_PUBLICATION_VERSION,
    appId: input.appId,
    runId: input.runId,
    revision: 0,
    generatedAt: input.now ?? new Date().toISOString(),
    manifest: null,
    idempotencyRecords: [],
    sourceApplyAllowed: false,
    notes: [
      'No host-exported component recipe registry manifest has been published.',
      'Recipe generation remains unavailable; this artifact does not invent registry entries.',
    ],
  };
}

export async function readComponentRecipeRegistryPublication(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<ComponentRecipeRegistryPublicationArtifact> {
  try {
    const artifact = JSON.parse(
      await readFile(registryPath(input), 'utf8'),
    ) as ComponentRecipeRegistryPublicationArtifact;
    assertPublication(artifact, input);
    return artifact;
  } catch (error) {
    if (isMissingFile(error)) return emptyComponentRecipeRegistryPublication(input);
    throw error;
  }
}

export async function publishComponentRecipeRegistryManifest(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  manifest: ComponentRecipeRegistryManifest;
  expectedRevision?: number;
  idempotencyKey: string;
  notes?: string;
  now?: () => Date;
  lockTimeoutMs?: number;
  staleLockMs?: number;
}): Promise<ComponentRecipeRegistryPublicationResult> {
  if (!input.idempotencyKey.trim()) {
    throw new Error('component recipe registry idempotencyKey must not be empty');
  }
  assertManifest(input.manifest);
  const path = registryPath(input);
  await mkdir(dirname(path), { recursive: true });
  return withLock(
    path,
    async () => {
      const current = await readComponentRecipeRegistryPublication(input);
      const fingerprint = fingerprintValue(input.manifest);
      const replay = current.idempotencyRecords.find(record => record.key === input.idempotencyKey);
      if (replay) {
        if (replay.fingerprint !== fingerprint || !current.manifest) {
          throw new Error(
            `component recipe registry idempotency conflict: ${input.idempotencyKey}`,
          );
        }
        return {
          status: 'replayed',
          revision: current.revision,
          manifest: current.manifest,
          sourceApplyAllowed: false,
        };
      }
      if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
        throw new Error(
          `component recipe registry revision conflict: expected ${input.expectedRevision}, current ${current.revision}`,
        );
      }
      const timestamp = (input.now ?? (() => new Date()))().toISOString();
      const next: ComponentRecipeRegistryPublicationArtifact = {
        ...current,
        revision: current.revision + 1,
        generatedAt: timestamp,
        manifest: input.manifest,
        idempotencyRecords: [
          ...current.idempotencyRecords,
          {
            key: input.idempotencyKey,
            fingerprint,
            createdAt: timestamp,
          },
        ],
        notes: input.notes ? [...current.notes, input.notes] : current.notes,
      };
      await atomicWriteJson(path, next);
      return {
        status: 'committed',
        revision: next.revision,
        manifest: input.manifest,
        sourceApplyAllowed: false,
      };
    },
    {
      timeoutMs: input.lockTimeoutMs ?? 2_000,
      staleLockMs: input.staleLockMs ?? 30_000,
    },
  );
}

function assertManifest(manifest: ComponentRecipeRegistryManifest) {
  if (!manifest || !Array.isArray(manifest.recipes)) {
    throw new Error('component recipe registry manifest is malformed');
  }
  const pin: ComponentRecipeRegistryPin = {
    registryId: manifest.registryId,
    registryVersion: manifest.registryVersion,
    manifestHash: manifest.manifestHash,
    recipes: manifest.recipes.map(recipe => ({
      recipeId: recipe.recipeId,
      recipeRevision: recipe.recipeRevision,
      recipeHash: recipe.recipeHash,
      rendererId: recipe.rendererId,
      targetNodeId: recipe.targetNodeId,
      targetSelector: recipe.targetSelector,
      placementCapability: recipe.placementCapability,
      dataBinding: { ...recipe.dataBinding },
    })),
  };
  const validation = validateComponentRecipeRegistryPin(manifest, pin);
  if (!validation.valid) {
    throw new Error(`${validation.reason.code}: ${validation.reason.message}`);
  }
  const { manifestHash, ...unsigned } = manifest;
  const expectedHash = fingerprintComponentRecipeRegistryManifest(unsigned);
  if (manifestHash !== expectedHash) {
    throw new Error(`component recipe registry manifest hash mismatch: expected ${expectedHash}`);
  }
}

function assertPublication(
  artifact: ComponentRecipeRegistryPublicationArtifact,
  expected: { appId: string; runId: string },
) {
  if (
    artifact.schemaVersion !== COMPONENT_RECIPE_REGISTRY_PUBLICATION_VERSION ||
    artifact.appId !== expected.appId ||
    artifact.runId !== expected.runId ||
    !Number.isSafeInteger(artifact.revision) ||
    artifact.revision < 0 ||
    artifact.sourceApplyAllowed !== false ||
    !Array.isArray(artifact.idempotencyRecords)
  ) {
    throw new Error('invalid component recipe registry publication artifact');
  }
  if (artifact.manifest) assertManifest(artifact.manifest);
}

function fingerprintValue(value: unknown) {
  return createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex');
}

function registryPath(input: { workspaceRoot: string; runId: string }) {
  return resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    COMPONENT_RECIPE_REGISTRY_ARTIFACT,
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

async function withLock<T>(
  path: string,
  action: () => Promise<T>,
  options: { timeoutMs: number; staleLockMs: number },
): Promise<T> {
  const lockPath = `${path}.lock`;
  const deadline = Date.now() + options.timeoutMs;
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
      if (await stale(lockPath, options.staleLockMs)) {
        await unlink(lockPath).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error(`component recipe registry lock timed out: ${lockPath}`);
      }
      await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS));
    }
  }
}

async function stale(path: string, staleLockMs: number) {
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

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
}

function isAlreadyExists(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'EEXIST';
}
