import type {
  BootstrapOperation,
  BootstrapOperationFailureCode,
  BootstrapOperationStep,
  NormalSession,
  SecurityAuditEvent,
} from '../../domain/security-control/index.js';
import type { ControlStore, PrepareBootstrapOperationResult } from './ports/control-store.js';
import type { SecretStore } from './ports/secret-store.js';
import type { SecurityTokenService } from './ports/security-token-service.js';

export interface BootstrapOperationIntent {
  readonly principalId: string;
  readonly principalDisplayName: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly teamHandle: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly storageProvider: 'notion' | 'obsidian';
  readonly workAreaIds: readonly string[];
  readonly storageConfigurationRevision: number;
  readonly storageSecretId: string;
}

export interface PrepareBootstrapOperationRequest {
  readonly setupSessionToken: string;
  readonly idempotencyKey: string;
  readonly intent: BootstrapOperationIntent;
}

export type RecordBootstrapStepRequest =
  | {
      readonly operationId: string;
      readonly expectedRevision: number;
      readonly step: BootstrapOperationStep;
      readonly state: 'succeeded';
      readonly receiptId: string;
    }
  | {
      readonly operationId: string;
      readonly expectedRevision: number;
      readonly step: BootstrapOperationStep;
      readonly state: 'failed';
      readonly receiptId?: string;
      readonly failureCode: BootstrapOperationFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
    };

export interface CommittedBootstrapOperation {
  readonly operation: BootstrapOperation;
  readonly normalSession: {
    readonly token: string;
    readonly session: NormalSession;
  };
  readonly recoveryCode: string;
}

export class BootstrapCoordinationService {
  constructor(
    private readonly store: ControlStore,
    private readonly tokens: SecurityTokenService,
    private readonly now: () => Date = () => new Date(),
    private readonly secrets?: SecretStore,
  ) {}

  prepare(request: PrepareBootstrapOperationRequest): PrepareBootstrapOperationResult {
    const setupSessionToken = requiredSecretInput(request.setupSessionToken);
    const idempotencyKey = requiredIdempotencyKey(request.idempotencyKey);
    const intent = normalizedIntent(request.intent);
    const idempotencyKeyDigest = this.tokens.digest(idempotencyKey);
    const requestFingerprint = this.tokens.digest(canonicalIntent(intent));
    const preparedAt = this.timestamp();
    const operationId = this.tokens.issueIdentifier('bootstrap-operation');

    return this.store.transaction(transaction =>
      transaction.prepareBootstrapOperation({
        operation: {
          operationId,
          idempotencyKeyDigest,
          requestFingerprint,
          ...intent,
        },
        setupSessionTokenDigest: this.tokens.digest(setupSessionToken),
        preparedAt,
        audit: this.audit('bootstrap-operation-prepared', preparedAt, undefined, operationId),
      }),
    );
  }

  read(operationId: string): BootstrapOperation | undefined {
    const id = requiredIdentifier(operationId);
    return this.store.transaction(transaction => transaction.readBootstrapOperation(id));
  }

  findByIdempotencyKey(idempotencyKey: string): BootstrapOperation | undefined {
    const digest = this.tokens.digest(requiredIdempotencyKey(idempotencyKey));
    return this.store.transaction(transaction =>
      transaction.findBootstrapOperationByIdempotencyKey(digest),
    );
  }

  recordStep(request: RecordBootstrapStepRequest): BootstrapOperation | undefined {
    const operationId = requiredIdentifier(request.operationId);
    const expectedRevision = validRevision(request.expectedRevision);
    const receiptId = request.receiptId ? requiredReceiptIdentifier(request.receiptId) : undefined;
    if (request.state === 'succeeded' && !receiptId) {
      throw new Error('Successful bootstrap step requires a safe receipt');
    }
    const updatedAt = this.timestamp();

    return this.store.transaction(transaction =>
      transaction.compareAndSetBootstrapOperationStep({
        operationId,
        expectedRevision,
        step: request.step,
        state: request.state,
        ...(receiptId ? { receiptId } : {}),
        ...(request.state === 'failed'
          ? {
              failureCode: request.failureCode,
              retryable: request.retryable,
              reconciliationRequired: request.reconciliationRequired,
            }
          : {}),
        updatedAt,
        audit: this.audit(
          request.state === 'failed'
            ? 'bootstrap-operation-failed'
            : 'bootstrap-operation-step-changed',
          updatedAt,
          undefined,
          operationId,
        ),
      }),
    );
  }

  resume(operationId: string, expectedRevision: number): BootstrapOperation | undefined {
    const id = requiredIdentifier(operationId);
    const revision = validRevision(expectedRevision);
    const resumedAt = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.resumeBootstrapOperation({
        operationId: id,
        expectedRevision: revision,
        resumedAt,
        audit: this.audit('bootstrap-operation-resumed', resumedAt, undefined, id),
      }),
    );
  }

  commit(
    operationId: string,
    expectedRevision: number,
    setupSessionToken: string,
    normalSessionTtlMs: number,
  ): CommittedBootstrapOperation | undefined {
    if (!this.secrets) return undefined;
    const id = requiredIdentifier(operationId);
    const revision = validRevision(expectedRevision);
    const setupTokenDigest = this.tokens.digest(requiredSecretInput(setupSessionToken));
    const committedAtDate = this.now();
    const committedAt = committedAtDate.toISOString();
    const operation = this.store.transaction(transaction => transaction.readBootstrapOperation(id));
    if (!operation) return undefined;
    const issued = this.tokens.issueOpaqueToken();
    const recovery = this.tokens.issueOpaqueToken();
    const recoveryId = this.tokens.issueIdentifier('recovery');
    const normalSession: NormalSession = {
      sessionId: this.tokens.issueIdentifier('session'),
      principalId: operation.principalId,
      issuedAt: committedAt,
      expiresAt: expiry(committedAtDate, normalSessionTtlMs),
    };

    const handoffSecret = this.secrets.store({
      purpose: `terminal-handoff:bootstrap:${id}`,
      value: JSON.stringify({
        version: 1,
        kind: 'bootstrap',
        subjectId: id,
        principalId: operation.principalId,
        sessionId: normalSession.sessionId,
        sessionToken: issued.token,
        recoveryId,
        recoveryCode: recovery.token,
      }),
    });

    let committed: BootstrapOperation | undefined;
    try {
      committed = this.store.transaction(transaction =>
        transaction.commitBootstrapOperation({
          operationId: id,
          expectedRevision: revision,
          setupSessionTokenDigest: setupTokenDigest,
          normalSession: {
            ...normalSession,
            tokenDigest: issued.digest,
          },
          recoveryCredential: {
            recoveryId,
            tokenDigest: recovery.digest,
            principalId: operation.principalId,
            issuedAt: committedAt,
          },
          handoffSecretReference: handoffSecret,
          handoffLookupDigest: setupTokenDigest,
          committedAt,
          audits: {
            operation: this.audit(
              'bootstrap-operation-committed',
              committedAt,
              operation.setupSessionId,
              id,
            ),
            bootstrap: this.audit(
              'bootstrap-state-changed',
              committedAt,
              operation.setupSessionId,
              id,
            ),
            permission: this.audit(
              'permission-granted',
              committedAt,
              operation.setupSessionId,
              operation.principalId,
            ),
            setupSession: this.audit(
              'setup-session-revoked',
              committedAt,
              operation.setupSessionId,
              operation.setupSessionId,
            ),
            normalSession: this.audit(
              'session-issued',
              committedAt,
              operation.principalId,
              normalSession.sessionId,
            ),
            recovery: this.audit(
              'recovery-issued',
              committedAt,
              operation.principalId,
              operation.principalId,
            ),
          },
        }),
      );
    } catch (error) {
      this.secrets.remove(handoffSecret);
      throw error;
    }
    if (!committed) this.secrets.remove(handoffSecret);
    return committed
      ? {
          operation: committed,
          normalSession: {
            token: issued.token,
            session: normalSession,
          },
          recoveryCode: recovery.token,
        }
      : undefined;
  }

  recoverCommittedHandoff(
    operationId: string,
    expectedPreparedRevision: number,
    setupSessionToken: string,
  ): CommittedBootstrapOperation | undefined {
    if (!this.secrets) return undefined;
    const id = requiredIdentifier(operationId);
    const expectedRevision = validRevision(expectedPreparedRevision);
    const lookupDigest = this.tokens.digest(requiredSecretInput(setupSessionToken));
    const at = this.timestamp();
    const recovered = this.store.transaction(transaction => {
      const operation = transaction.readBootstrapOperation(id);
      const handoff = transaction.readTerminalSessionHandoff('bootstrap', lookupDigest, at);
      if (
        !operation ||
        operation.state !== 'committed' ||
        operation.revision !== expectedRevision + 1 ||
        !handoff ||
        handoff.subjectId !== operation.operationId ||
        handoff.principalId !== operation.principalId ||
        !handoff.recoveryId
      ) {
        return undefined;
      }
      return { operation, handoff };
    });
    if (!recovered) return undefined;

    try {
      const metadata = this.secrets.metadata(recovered.handoff.secretReference);
      if (metadata?.purpose !== `terminal-handoff:bootstrap:${recovered.operation.operationId}`) {
        return undefined;
      }
      const payload = bootstrapHandoffPayload(this.secrets.read(recovered.handoff.secretReference));
      const session = this.store.transaction(transaction =>
        transaction.findNormalSession(this.tokens.digest(payload.sessionToken), at),
      );
      const recovery = this.store.transaction(transaction =>
        transaction.findRecoveryCredential(this.tokens.digest(payload.recoveryCode)),
      );
      if (
        payload.subjectId !== recovered.operation.operationId ||
        payload.principalId !== recovered.operation.principalId ||
        payload.sessionId !== recovered.handoff.session.sessionId ||
        payload.recoveryId !== recovered.handoff.recoveryId ||
        session?.sessionId !== recovered.handoff.session.sessionId ||
        recovery?.recoveryId !== recovered.handoff.recoveryId ||
        recovery.principalId !== recovered.operation.principalId
      ) {
        return undefined;
      }
      return {
        operation: recovered.operation,
        normalSession: {
          token: payload.sessionToken,
          session: recovered.handoff.session,
        },
        recoveryCode: payload.recoveryCode,
      };
    } catch {
      return undefined;
    }
  }

  private timestamp(): string {
    return this.now().toISOString();
  }

  private audit(
    type: SecurityAuditEvent['type'],
    occurredAt: string,
    actorId?: string,
    subjectId?: string,
  ): SecurityAuditEvent {
    return {
      eventId: this.tokens.issueIdentifier('audit'),
      type,
      ...(actorId ? { actorId } : {}),
      ...(subjectId ? { subjectId } : {}),
      occurredAt,
    };
  }
}

interface BootstrapHandoffPayload {
  readonly subjectId: string;
  readonly principalId: string;
  readonly sessionId: string;
  readonly sessionToken: string;
  readonly recoveryId: string;
  readonly recoveryCode: string;
}

function bootstrapHandoffPayload(value: string): BootstrapHandoffPayload {
  const parsed = JSON.parse(value) as Record<string, unknown>;
  if (
    parsed.version !== 1 ||
    parsed.kind !== 'bootstrap' ||
    !safePayloadText(parsed.subjectId) ||
    !safePayloadText(parsed.principalId) ||
    !safePayloadText(parsed.sessionId) ||
    !safePayloadText(parsed.sessionToken) ||
    !safePayloadText(parsed.recoveryId) ||
    !safePayloadText(parsed.recoveryCode)
  ) {
    throw new Error('Bootstrap terminal handoff is unavailable');
  }
  return {
    subjectId: parsed.subjectId,
    principalId: parsed.principalId,
    sessionId: parsed.sessionId,
    sessionToken: parsed.sessionToken,
    recoveryId: parsed.recoveryId,
    recoveryCode: parsed.recoveryCode,
  };
}

function safePayloadText(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= 512;
}

function normalizedIntent(intent: BootstrapOperationIntent): BootstrapOperationIntent {
  return {
    principalId: requiredIdentifier(intent.principalId),
    principalDisplayName: requiredDisplayName(intent.principalDisplayName),
    teamId: requiredIdentifier(intent.teamId),
    teamName: requiredDisplayName(intent.teamName),
    teamHandle: requiredIdentifier(intent.teamHandle),
    projectId: requiredIdentifier(intent.projectId),
    projectName: requiredDisplayName(intent.projectName),
    storageProvider: requiredStorageProvider(intent.storageProvider),
    workAreaIds: requiredWorkAreaIds(intent.workAreaIds),
    storageConfigurationRevision: validRevision(intent.storageConfigurationRevision),
    storageSecretId: requiredIdentifier(intent.storageSecretId),
  };
}

function canonicalIntent(intent: BootstrapOperationIntent): string {
  return JSON.stringify([
    intent.principalId,
    intent.principalDisplayName,
    intent.teamId,
    intent.teamName,
    intent.teamHandle,
    intent.projectId,
    intent.projectName,
    intent.storageProvider,
    ...intent.workAreaIds,
    intent.storageConfigurationRevision,
    intent.storageSecretId,
  ]);
}

function requiredStorageProvider(value: string): 'notion' | 'obsidian' {
  if (value !== 'notion' && value !== 'obsidian') {
    throw new Error('Bootstrap coordination storage provider is invalid');
  }
  return value;
}

function requiredWorkAreaIds(values: readonly string[]): readonly string[] {
  if (!Array.isArray(values) || values.length === 0 || values.length > 100) {
    throw new Error('Bootstrap coordination work areas are invalid');
  }
  const normalized = values.map(requiredIdentifier);
  if (new Set(normalized).size !== normalized.length) {
    throw new Error('Bootstrap coordination work areas are invalid');
  }
  return normalized;
}

function requiredIdentifier(value: string): string {
  const normalized = value.trim();
  if (
    !normalized ||
    normalized.length > 200 ||
    !/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(normalized)
  ) {
    throw new Error('Bootstrap coordination identifier is invalid');
  }
  return normalized;
}

function requiredDisplayName(value: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > 200 || containsControlCharacter(normalized)) {
    throw new Error('Bootstrap coordination display value is invalid');
  }
  return normalized;
}

function containsControlCharacter(value: string): boolean {
  return Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });
}

function requiredReceiptIdentifier(value: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > 200 || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(normalized)) {
    throw new Error('Bootstrap coordination receipt is invalid');
  }
  return normalized;
}

function requiredSecretInput(value: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > 512) {
    throw new Error('Bootstrap coordination credential is invalid');
  }
  return normalized;
}

function requiredIdempotencyKey(value: string): string {
  const normalized = value.trim();
  if (normalized.length < 22 || normalized.length > 200 || !/^[A-Za-z0-9._~-]+$/.test(normalized)) {
    throw new Error('Bootstrap idempotency key is invalid');
  }
  return normalized;
}

function validRevision(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('Bootstrap coordination revision is invalid');
  }
  return value;
}

function expiry(start: Date, ttlMs: number): string {
  if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
    throw new Error('Bootstrap normal-session TTL is invalid');
  }
  return new Date(start.getTime() + ttlMs).toISOString();
}
