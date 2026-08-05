import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import type { DesignImageConcept } from './design-concept-contracts.js';
import {
  DESIGN_IMAGE_OPERATION_ARTIFACT_SCHEMA_VERSION,
  DESIGN_IMAGE_OPERATION_SCHEMA_VERSION,
  type DesignImageGenerationOperation,
  type DesignImageGenerationOperationArtifact,
  type DesignImageCancellationCommandResult,
  type DesignImageCancellationEvidence,
  type DesignImageCancellationIntent,
  type DesignImageOperationCommandResult,
  type DesignImageProviderAttempt,
  type DesignImageOperationState,
} from './design-image-operation-contracts.js';
import type { ImageGenerationGovernancePort } from './design-image-generation-governance-port.js';

export const DESIGN_IMAGE_OPERATION_ARTIFACT = 'image-generation-operations.json';
const TERMINAL_STATES = new Set<DesignImageOperationState>([
  'partial',
  'completed',
  'failed',
  'cancelled',
  'unavailable',
]);
const LOCK_RETRY_MS = 20;
const MAX_CANCELLATION_INTENTS = 128;
const PENDING_CANCELLATION_RETENTION_MS = 5 * 60_000;

export class DesignImageOperationRevisionConflictError extends Error {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `design image operation revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
    );
    this.name = 'DesignImageOperationRevisionConflictError';
  }
}

export class DesignImageOperationIdempotencyConflictError extends Error {
  constructor(readonly idempotencyKey: string) {
    super(`design image operation idempotency conflict: ${idempotencyKey}`);
    this.name = 'DesignImageOperationIdempotencyConflictError';
  }
}

export function fingerprintDesignImageRequest(value: unknown): `sha256:${string}` {
  return `sha256:${createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex')}`;
}

export async function readDesignImageOperationArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<DesignImageGenerationOperationArtifact> {
  const path = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_IMAGE_OPERATION_ARTIFACT,
  );
  try {
    const artifact = JSON.parse(
      await readFile(path, 'utf8'),
    ) as DesignImageGenerationOperationArtifact;
    assertArtifact(artifact, input);
    return {
      ...artifact,
      operations: artifact.operations.map(operation => {
        const providerAttempts = (
          operation as DesignImageGenerationOperation & {
            providerAttempts?: DesignImageProviderAttempt[];
          }
        ).providerAttempts;
        if (providerAttempts !== undefined && !Array.isArray(providerAttempts)) {
          throw new Error('invalid design image operation provider attempt evidence');
        }
        if (
          operation.cancellation !== undefined &&
          (operation.state !== 'cancelled' ||
            !isValidCancellationEvidence(operation.cancellation, operation))
        ) {
          throw new Error('invalid design image operation cancellation evidence');
        }
        return { ...operation, providerAttempts: providerAttempts ?? [] };
      }),
      cancellationIntents: normalizeCancellationIntents(artifact.cancellationIntents),
    };
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    const now = new Date().toISOString();
    return {
      schemaVersion: DESIGN_IMAGE_OPERATION_ARTIFACT_SCHEMA_VERSION,
      appId: input.appId,
      runId: input.runId,
      revision: 0,
      generatedAt: now,
      operations: [],
      cancellationIntents: [],
      sourceApplyAllowed: false,
      notes: [
        'Image generation operations reserve provider dispatch before any billable request.',
        'Provider binary payloads and temporary asset references are never persisted here.',
      ],
    };
  }
}

export async function readDesignImageCancellationIntent(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
}): Promise<DesignImageCancellationIntent | undefined> {
  return (await readDesignImageOperationArtifact(input)).cancellationIntents?.find(
    intent => intent.operationId === input.operationId,
  );
}

export async function requestDesignImageOperationCancellation(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  reason: string;
  now?: () => Date;
}): Promise<DesignImageCancellationCommandResult> {
  const operationId = input.operationId.trim();
  const reason = input.reason.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(operationId)) {
    throw new Error('invalid image operation cancellation id');
  }
  if (
    !reason ||
    reason.length > 256 ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(reason)
  ) {
    throw new Error('invalid image operation cancellation reason');
  }
  const path = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_IMAGE_OPERATION_ARTIFACT,
  );
  await mkdir(dirname(path), { recursive: true });
  return withLock(path, async () => {
    const current = await readDesignImageOperationArtifact(input);
    const operation = current.operations.find(candidate => candidate.id === operationId);
    if (operation && TERMINAL_STATES.has(operation.state)) {
      return {
        status: 'already-terminal',
        revision: current.revision,
        operation,
      };
    }
    const existing = current.cancellationIntents?.find(
      intent => intent.operationId === operationId,
    );
    if (existing) {
      return {
        status: 'replayed',
        revision: current.revision,
        intent: existing,
        operation,
      };
    }
    const requestedAt = (input.now ?? (() => new Date()))().toISOString();
    const intent: DesignImageCancellationIntent = { operationId, reason, requestedAt };
    const requestedAtMs = Date.parse(requestedAt);
    const retained = (current.cancellationIntents ?? []).filter(candidate => {
      const candidateOperation = current.operations.find(
        operationEntry => operationEntry.id === candidate.operationId,
      );
      if (candidateOperation && TERMINAL_STATES.has(candidateOperation.state)) return false;
      if (candidateOperation) return true;
      return requestedAtMs - Date.parse(candidate.requestedAt) <= PENDING_CANCELLATION_RETENTION_MS;
    });
    if (retained.length >= MAX_CANCELLATION_INTENTS) {
      throw new Error('image operation cancellation intent limit reached');
    }
    const next: DesignImageGenerationOperationArtifact = {
      ...current,
      revision: current.revision + 1,
      generatedAt: requestedAt,
      cancellationIntents: [...retained, intent],
    };
    await atomicWrite(path, next);
    return {
      status: 'committed',
      revision: next.revision,
      intent,
      operation,
    };
  });
}

export async function beginDesignImageOperation(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  idempotencyKey: string;
  requestId: string;
  requestFingerprint: `sha256:${string}`;
  candidateCount: number;
  retryOfOperationId?: string;
  expectedRevision?: number;
  now?: () => Date;
}): Promise<DesignImageOperationCommandResult> {
  if (!input.operationId.trim() || !input.idempotencyKey.trim() || !input.requestId.trim()) {
    throw new Error('image operation identity fields must not be empty');
  }
  if (!Number.isSafeInteger(input.candidateCount) || input.candidateCount < 1) {
    throw new Error(`invalid image operation candidate count: ${input.candidateCount}`);
  }
  return mutate(input, artifact => {
    const existingByKey = artifact.operations.find(
      operation => operation.idempotencyKey === input.idempotencyKey,
    );
    if (existingByKey) {
      if (
        existingByKey.requestFingerprint !== input.requestFingerprint ||
        existingByKey.requestId !== input.requestId ||
        existingByKey.candidateCount !== input.candidateCount
      ) {
        throw new DesignImageOperationIdempotencyConflictError(input.idempotencyKey);
      }
      return { replay: existingByKey };
    }
    if (artifact.operations.some(operation => operation.id === input.operationId)) {
      throw new Error(`design image operation id already exists: ${input.operationId}`);
    }
    if (input.retryOfOperationId) {
      const previous = artifact.operations.find(
        operation => operation.id === input.retryOfOperationId,
      );
      if (
        !previous ||
        !['partial', 'failed', 'cancelled', 'unavailable'].includes(previous.state)
      ) {
        throw new Error(
          `image operation retry requires a partial, failed, cancelled, or unavailable predecessor: ${input.retryOfOperationId}`,
        );
      }
      if (previous.requestFingerprint !== input.requestFingerprint) {
        throw new Error(`image operation retry fingerprint mismatch: ${input.retryOfOperationId}`);
      }
    }
    const now = (input.now ?? (() => new Date()))().toISOString();
    const operation: DesignImageGenerationOperation = {
      schemaVersion: DESIGN_IMAGE_OPERATION_SCHEMA_VERSION,
      id: input.operationId,
      revision: 1,
      idempotencyKey: input.idempotencyKey,
      requestId: input.requestId,
      requestFingerprint: input.requestFingerprint,
      candidateCount: input.candidateCount,
      generationMetrics: {
        initialCandidateCount: input.candidateCount,
        regeneratedCandidateCount: 0,
        regenerationRounds: 0,
        providerCandidateDispatchCount: 0,
        qualityCriticProviderStartCount: 0,
        qualityEvaluatedCandidateCount: 0,
        qualityRejectedCandidateCount: 0,
        qualityCritiqueFailureCount: 0,
      },
      state: 'queued',
      imageConceptIds: [],
      imageConcepts: [],
      providerAttempts: [],
      failures: [],
      retryOfOperationId: input.retryOfOperationId,
      createdAt: now,
      updatedAt: now,
      sourceApplyAllowed: false,
    };
    return { nextOperations: [...artifact.operations, operation], operation };
  });
}

export async function startDesignImageOperation(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  expectedOperationRevision: number;
  providerId: string;
  modelId: string;
  now?: () => Date;
}): Promise<DesignImageOperationCommandResult> {
  return transition(input, operation => {
    if (operation.state !== 'queued') {
      throw new Error(`image operation can start only from queued: ${operation.state}`);
    }
    return {
      ...operation,
      state: 'generating',
      providerId: input.providerId,
      modelId: input.modelId,
      generationMetrics: {
        ...(operation.generationMetrics ?? {
          initialCandidateCount: operation.candidateCount,
          regeneratedCandidateCount: 0,
          regenerationRounds: 0,
          providerCandidateDispatchCount: 0,
          qualityCriticProviderStartCount: 0,
          qualityEvaluatedCandidateCount: 0,
          qualityRejectedCandidateCount: 0,
          qualityCritiqueFailureCount: 0,
        }),
        providerCandidateDispatchCount: 0,
      },
    };
  });
}

export async function authorizeDesignImageOperation(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  expectedOperationRevision: number;
  authorizationId: string;
  currency: string;
  unitCostMinor: number;
  authorizedMinorUnits: number;
  unitLimit: number;
  critic?: {
    providerId: string;
    modelId: string;
    unitCostMinor: number;
    authorizedMinorUnits: number;
    unitLimit: number;
  };
  now?: () => Date;
}): Promise<DesignImageOperationCommandResult> {
  return transition(input, operation => {
    if (operation.state !== 'queued' || operation.governance) {
      throw new Error('image operation governance can be authorized only once while queued');
    }
    if (
      !input.authorizationId.trim() ||
      !input.currency.trim() ||
      !Number.isSafeInteger(input.unitCostMinor) ||
      input.unitCostMinor < 0 ||
      !Number.isSafeInteger(input.authorizedMinorUnits) ||
      input.authorizedMinorUnits < 0 ||
      !Number.isSafeInteger(input.unitLimit) ||
      input.unitLimit < 1 ||
      input.authorizedMinorUnits !== input.unitCostMinor * input.unitLimit ||
      (input.critic !== undefined &&
        (!input.critic.providerId.trim() ||
          !input.critic.modelId.trim() ||
          !Number.isSafeInteger(input.critic.unitCostMinor) ||
          input.critic.unitCostMinor < 0 ||
          !Number.isSafeInteger(input.critic.authorizedMinorUnits) ||
          input.critic.authorizedMinorUnits < 0 ||
          !Number.isSafeInteger(input.critic.unitLimit) ||
          input.critic.unitLimit < 1 ||
          input.critic.authorizedMinorUnits !==
            input.critic.unitCostMinor * input.critic.unitLimit))
    ) {
      throw new Error('invalid image operation governance authorization');
    }
    return {
      ...operation,
      governance: {
        authorizationId: input.authorizationId,
        currency: input.currency,
        unitCostMinor: input.unitCostMinor,
        authorizedMinorUnits: input.authorizedMinorUnits,
        unitLimit: input.unitLimit,
        status: 'authorized',
        consumedUnits: 0,
        settledMinorUnits: 0,
        ...(input.critic
          ? {
              critic: {
                ...input.critic,
                consumedUnits: 0,
                settledMinorUnits: 0,
              },
            }
          : {}),
      },
    };
  });
}

export async function finalizeDesignImageOperation(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  expectedOperationRevision: number;
  state: Exclude<DesignImageOperationState, 'queued' | 'generating'>;
  imageConcepts?: DesignImageConcept[];
  providerAttempts?: DesignImageProviderAttempt[];
  failures?: DesignImageGenerationOperation['failures'];
  reason?: string;
  regeneratedCandidateCount?: number;
  regenerationRounds?: number;
  providerCandidateDispatchCount?: number;
  qualityCriticProviderStartCount?: number;
  qualityEvaluatedCandidateCount?: number;
  qualityRejectedCandidateCount?: number;
  qualityCritiqueFailureCount?: number;
  governanceSettlement?: {
    status: 'settled' | 'released';
    consumedUnits: number;
    criticConsumedUnits?: number;
    settledMinorUnits: number;
  };
  cancellation?: DesignImageCancellationEvidence;
  now?: () => Date;
}): Promise<DesignImageOperationCommandResult> {
  return transition(input, operation => {
    if (TERMINAL_STATES.has(operation.state)) {
      throw new Error(`image operation is already terminal: ${operation.state}`);
    }
    if (!['queued', 'generating', 'partial'].includes(operation.state)) {
      throw new Error(`image operation cannot finalize from state: ${operation.state}`);
    }
    const imageConcepts = input.imageConcepts ?? [];
    const imageConceptIds = [...new Set(imageConcepts.map(concept => concept.id))];
    if (
      imageConcepts.some(
        concept => concept.executable !== false || concept.sourceApplyAllowed !== false,
      ) ||
      imageConceptIds.length !== imageConcepts.length
    ) {
      throw new Error('image operation concepts must be unique, reference-only artifacts');
    }
    if (input.state === 'completed' && imageConceptIds.length === 0) {
      throw new Error('completed image operation requires at least one image concept');
    }
    const providerAttempts = input.providerAttempts ?? operation.providerAttempts ?? [];
    assertProviderAttempts(providerAttempts, operation);
    if (
      input.governanceSettlement &&
      (!operation.governance ||
        !Number.isSafeInteger(input.governanceSettlement.consumedUnits) ||
        input.governanceSettlement.consumedUnits < 0 ||
        input.governanceSettlement.consumedUnits > operation.governance.unitLimit ||
        input.governanceSettlement.settledMinorUnits !==
          input.governanceSettlement.consumedUnits * operation.governance.unitCostMinor +
            (input.governanceSettlement.criticConsumedUnits ?? 0) *
              (operation.governance.critic?.unitCostMinor ?? 0) ||
        !Number.isSafeInteger(input.governanceSettlement.criticConsumedUnits ?? 0) ||
        (input.governanceSettlement.criticConsumedUnits ?? 0) < 0 ||
        (input.governanceSettlement.criticConsumedUnits ?? 0) >
          (operation.governance.critic?.unitLimit ?? 0))
    ) {
      throw new Error('invalid image operation governance settlement');
    }
    if (
      input.cancellation !== undefined &&
      (input.state !== 'cancelled' || !isValidCancellationEvidence(input.cancellation, operation))
    ) {
      throw new Error('invalid image operation cancellation evidence');
    }
    return {
      ...operation,
      state: input.state,
      imageConceptIds,
      imageConcepts,
      providerAttempts,
      failures: input.failures ?? [],
      reason: input.reason,
      cancellation: input.cancellation ?? operation.cancellation,
      governance:
        operation.governance && input.governanceSettlement
          ? {
              ...operation.governance,
              ...input.governanceSettlement,
              ...(operation.governance.critic
                ? {
                    critic: {
                      ...operation.governance.critic,
                      consumedUnits: input.governanceSettlement.criticConsumedUnits ?? 0,
                      settledMinorUnits:
                        (input.governanceSettlement.criticConsumedUnits ?? 0) *
                        operation.governance.critic.unitCostMinor,
                    },
                  }
                : {}),
            }
          : operation.governance,
      generationMetrics: {
        ...(operation.generationMetrics ?? {
          initialCandidateCount: operation.candidateCount,
          regeneratedCandidateCount: 0,
          regenerationRounds: 0,
          providerCandidateDispatchCount: operation.candidateCount,
          qualityCriticProviderStartCount: 0,
          qualityEvaluatedCandidateCount: 0,
          qualityRejectedCandidateCount: 0,
          qualityCritiqueFailureCount: 0,
        }),
        ...(input.regeneratedCandidateCount === undefined
          ? {}
          : { regeneratedCandidateCount: input.regeneratedCandidateCount }),
        ...(input.regenerationRounds === undefined
          ? {}
          : { regenerationRounds: input.regenerationRounds }),
        ...(input.providerCandidateDispatchCount === undefined
          ? {}
          : { providerCandidateDispatchCount: input.providerCandidateDispatchCount }),
        ...(input.qualityCriticProviderStartCount === undefined
          ? {}
          : { qualityCriticProviderStartCount: input.qualityCriticProviderStartCount }),
        ...(input.qualityEvaluatedCandidateCount === undefined
          ? {}
          : { qualityEvaluatedCandidateCount: input.qualityEvaluatedCandidateCount }),
        ...(input.qualityRejectedCandidateCount === undefined
          ? {}
          : { qualityRejectedCandidateCount: input.qualityRejectedCandidateCount }),
        ...(input.qualityCritiqueFailureCount === undefined
          ? {}
          : { qualityCritiqueFailureCount: input.qualityCritiqueFailureCount }),
      },
    };
  });
}

export async function reconcileInterruptedDesignImageOperations(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  staleBefore: Date;
  excludeOperationIds?: readonly string[];
  reason?: string;
  governance?: Pick<ImageGenerationGovernancePort, 'reconcileInterrupted'>;
  now?: () => Date;
}): Promise<DesignImageOperationCommandResult[]> {
  const artifact = await readDesignImageOperationArtifact(input);
  const excluded = new Set(input.excludeOperationIds ?? []);
  const staleBefore = input.staleBefore.getTime();
  if (!Number.isFinite(staleBefore)) {
    throw new Error('image operation reconciliation requires a valid stale-before time');
  }
  const interrupted = artifact.operations.filter(
    operation =>
      ['queued', 'generating'].includes(operation.state) &&
      !excluded.has(operation.id) &&
      Date.parse(operation.updatedAt) <= staleBefore,
  );
  const results: DesignImageOperationCommandResult[] = [];
  for (const operation of interrupted) {
    try {
      const reason = input.reason ?? 'image-generation-interrupted-runtime-restart';
      const governanceSettlement =
        operation.governance?.status === 'authorized'
          ? await reconcileInterruptedGovernance(input.governance, operation, reason)
          : undefined;
      const intent = artifact.cancellationIntents?.find(
        candidate => candidate.operationId === operation.id,
      );
      const observedDispatchCount = Math.max(
        operation.generationMetrics?.providerCandidateDispatchCount ?? 0,
        governanceSettlement?.consumedUnits ?? operation.governance?.consumedUnits ?? 0,
      );
      results.push(
        await finalizeDesignImageOperation({
          workspaceRoot: input.workspaceRoot,
          runId: input.runId,
          appId: input.appId,
          operationId: operation.id,
          expectedOperationRevision: operation.revision,
          state: 'cancelled',
          imageConcepts: [],
          failures: operation.failures,
          reason,
          governanceSettlement,
          cancellation: {
            operationId: operation.id,
            reason,
            requestedAt: intent?.requestedAt ?? (input.now ?? (() => new Date()))().toISOString(),
            origin: intent ? 'user' : 'runtime-recovery',
            runtimeAbortObserved: false,
            providerCompletion:
              observedDispatchCount > 0 ? 'uncertain-after-runtime-loss' : 'not-dispatched',
            settlement:
              governanceSettlement?.status === 'released'
                ? 'released'
                : governanceSettlement?.status === 'settled'
                  ? 'settled-observed-units'
                  : 'not-authorized',
          },
          now: input.now,
        }),
      );
    } catch (error) {
      if (!(error instanceof DesignImageOperationRevisionConflictError)) throw error;
      const current = (
        await readDesignImageOperationArtifact({
          workspaceRoot: input.workspaceRoot,
          runId: input.runId,
          appId: input.appId,
        })
      ).operations.find(candidate => candidate.id === operation.id);
      if (!current || !TERMINAL_STATES.has(current.state)) throw error;
    }
  }
  return results;
}

async function reconcileInterruptedGovernance(
  governance: Pick<ImageGenerationGovernancePort, 'reconcileInterrupted'> | undefined,
  operation: DesignImageGenerationOperation,
  reason: string,
) {
  if (!governance || !operation.governance) {
    throw new Error(
      `authorized image operation reconciliation requires its transactional governance ledger: ${operation.id}`,
    );
  }
  return governance.reconcileInterrupted({
    operationId: operation.id,
    authorizationId: operation.governance.authorizationId,
    reason,
  });
}

async function transition(
  input: {
    workspaceRoot: string;
    runId: string;
    appId: string;
    operationId: string;
    expectedOperationRevision: number;
    now?: () => Date;
  },
  project: (operation: DesignImageGenerationOperation) => DesignImageGenerationOperation,
): Promise<DesignImageOperationCommandResult> {
  return mutate(input, artifact => {
    const index = artifact.operations.findIndex(operation => operation.id === input.operationId);
    if (index < 0) throw new Error(`design image operation not found: ${input.operationId}`);
    const current = artifact.operations[index]!;
    if (current.revision !== input.expectedOperationRevision) {
      throw new DesignImageOperationRevisionConflictError(
        input.expectedOperationRevision,
        current.revision,
      );
    }
    const now = (input.now ?? (() => new Date()))().toISOString();
    const projected = project(current);
    const operation: DesignImageGenerationOperation = {
      ...projected,
      revision: current.revision + 1,
      updatedAt: now,
      ...(TERMINAL_STATES.has(projected.state) ? { completedAt: now } : {}),
    };
    const nextOperations = [...artifact.operations];
    nextOperations[index] = operation;
    return { nextOperations, operation };
  });
}

async function mutate(
  input: {
    workspaceRoot: string;
    runId: string;
    appId: string;
    expectedRevision?: number;
  },
  change: (artifact: DesignImageGenerationOperationArtifact) =>
    | { replay: DesignImageGenerationOperation }
    | {
        nextOperations: DesignImageGenerationOperation[];
        operation: DesignImageGenerationOperation;
      },
): Promise<DesignImageOperationCommandResult> {
  const path = resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_IMAGE_OPERATION_ARTIFACT,
  );
  await mkdir(dirname(path), { recursive: true });
  return withLock(path, async () => {
    const current = await readDesignImageOperationArtifact(input);
    const changed = change(current);
    if ('replay' in changed) {
      return { status: 'replayed', revision: current.revision, operation: changed.replay };
    }
    if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
      throw new DesignImageOperationRevisionConflictError(input.expectedRevision, current.revision);
    }
    const generatedAt = changed.operation.updatedAt;
    const next: DesignImageGenerationOperationArtifact = {
      ...current,
      revision: current.revision + 1,
      generatedAt,
      operations: changed.nextOperations,
    };
    await atomicWrite(path, next);
    return { status: 'committed', revision: next.revision, operation: changed.operation };
  });
}

async function withLock<T>(path: string, action: () => Promise<T>): Promise<T> {
  const lockPath = `${path}.lock`;
  const deadline = Date.now() + 2_000;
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
      try {
        if (Date.now() - (await stat(lockPath)).mtimeMs > 30_000) {
          await unlink(lockPath).catch(() => undefined);
          continue;
        }
      } catch (statError) {
        if (!isMissingFile(statError)) throw statError;
      }
      if (Date.now() >= deadline) throw new Error(`image operation lock timed out: ${lockPath}`);
      await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS));
    }
  }
}

async function atomicWrite(path: string, value: unknown): Promise<void> {
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

function assertArtifact(
  artifact: DesignImageGenerationOperationArtifact,
  expected: { appId: string; runId: string },
): void {
  if (
    artifact.schemaVersion !== DESIGN_IMAGE_OPERATION_ARTIFACT_SCHEMA_VERSION ||
    artifact.appId !== expected.appId ||
    artifact.runId !== expected.runId ||
    !Number.isSafeInteger(artifact.revision) ||
    artifact.revision < 0 ||
    artifact.sourceApplyAllowed !== false ||
    !Array.isArray(artifact.operations)
  ) {
    throw new Error('invalid design image operation artifact');
  }
}

function assertProviderAttempts(
  attempts: readonly DesignImageProviderAttempt[],
  operation: DesignImageGenerationOperation,
): void {
  const identities = new Set<string>();
  for (const attempt of attempts) {
    const identity = `${attempt.round}:${attempt.candidateId}`;
    if (
      identities.has(identity) ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(attempt.candidateId) ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(attempt.directionId) ||
      !attempt.providerId.trim() ||
      !attempt.modelId.trim() ||
      attempt.providerId !== operation.providerId ||
      attempt.modelId !== operation.modelId ||
      !Number.isSafeInteger(attempt.round) ||
      attempt.round < 0 ||
      attempt.round > 1 ||
      !Number.isSafeInteger(attempt.attemptCount) ||
      attempt.attemptCount < 1 ||
      attempt.attemptCount > 8 ||
      (attempt.providerRequestId !== undefined &&
        !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(attempt.providerRequestId)) ||
      (attempt.failureCode !== undefined &&
        !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u.test(attempt.failureCode)) ||
      (attempt.outcome === 'succeeded' &&
        (attempt.failureCode !== undefined || attempt.retryable !== undefined))
    ) {
      throw new Error('invalid redacted image provider attempt evidence');
    }
    identities.add(identity);
  }
}

function normalizeCancellationIntents(
  value: DesignImageCancellationIntent[] | undefined,
): DesignImageCancellationIntent[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_CANCELLATION_INTENTS) {
    throw new Error('invalid design image cancellation intents');
  }
  const operationIds = new Set<string>();
  for (const intent of value) {
    if (
      operationIds.has(intent.operationId) ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(intent.operationId) ||
      !intent.reason?.trim() ||
      intent.reason.length > 256 ||
      !Number.isFinite(Date.parse(intent.requestedAt))
    ) {
      throw new Error('invalid design image cancellation intent');
    }
    operationIds.add(intent.operationId);
  }
  return value;
}

function isValidCancellationEvidence(
  evidence: DesignImageCancellationEvidence,
  operation: DesignImageGenerationOperation,
): boolean {
  return (
    evidence.operationId === operation.id &&
    Boolean(evidence.reason.trim()) &&
    evidence.reason.length <= 256 &&
    Number.isFinite(Date.parse(evidence.requestedAt)) &&
    ['user', 'timeout', 'provider', 'runtime-recovery'].includes(evidence.origin) &&
    typeof evidence.runtimeAbortObserved === 'boolean' &&
    [
      'not-dispatched',
      'completed-before-cancel',
      'uncertain-after-abort',
      'uncertain-after-runtime-loss',
    ].includes(evidence.providerCompletion) &&
    ['not-authorized', 'released', 'settled-observed-units'].includes(evidence.settlement)
  );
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
