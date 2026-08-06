import {
  STORAGE_MANAGE_PERMISSION,
  type BootstrapControlState,
  type BootstrapPhase,
  type NormalSession,
  type PermissionGrant,
  type SecurityAuditEvent,
  type SetupSession,
} from '../../domain/security-control/index.js';
import type { ControlStore } from './ports/control-store.js';
import type { SecurityTokenService } from './ports/security-token-service.js';

export interface IssuedSetupSession {
  readonly token: string;
  readonly session: SetupSession;
}

export type BootstrapClaimResult =
  | { readonly claimed: true; readonly setup: IssuedSetupSession }
  | { readonly claimed: false };

export interface IssuedNormalSession {
  readonly token: string;
  readonly session: NormalSession;
}

export class SecurityControlService {
  constructor(
    private readonly store: ControlStore,
    private readonly tokens: SecurityTokenService,
    private readonly now: () => Date = () => new Date(),
  ) {}

  readBootstrap(): BootstrapControlState {
    return this.store.transaction(transaction => transaction.readBootstrap());
  }

  initializeBootstrapToken(
    token?: string,
  ): { token: string; state: BootstrapControlState } | undefined {
    const issued =
      token === undefined ? this.tokens.issueOpaqueToken() : issueAcceptedToken(token, this.tokens);
    const at = this.timestamp();
    const state = this.store.transaction(transaction => {
      const current = transaction.readBootstrap();
      return transaction.registerBootstrapToken({
        expectedRevision: current.revision,
        tokenDigest: issued.digest,
        updatedAt: at,
        audit: this.audit('bootstrap-token-configured', at),
      });
    });

    return state ? { token: issued.token, state } : undefined;
  }

  claimBootstrap(token: string, setupSessionTtlMs: number): BootstrapClaimResult {
    const at = this.now();
    const occurredAt = at.toISOString();
    const issued = this.tokens.issueOpaqueToken();
    const setupSessionId = this.tokens.issueIdentifier('setup');
    const session: SetupSession = {
      setupSessionId,
      issuedAt: occurredAt,
      expiresAt: expiresAt(at, setupSessionTtlMs),
    };
    const state = this.store.transaction(transaction =>
      transaction.claimBootstrap({
        tokenDigest: this.tokens.digest(requireNonEmpty(token)),
        setupSession: { ...session, tokenDigest: issued.digest },
        claimedAt: occurredAt,
        audit: this.audit('bootstrap-claimed', occurredAt, undefined, setupSessionId),
      }),
    );

    return state ? { claimed: true, setup: { token: issued.token, session } } : { claimed: false };
  }

  transitionBootstrap(
    expectedRevision: number,
    state: Exclude<BootstrapPhase, 'uninitialized'>,
    options: { readonly resumable?: boolean; readonly retryable?: boolean } = {},
  ): BootstrapControlState | undefined {
    const at = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.compareAndSetBootstrap({
        expectedRevision,
        state,
        updatedAt: at,
        resumable: options.resumable,
        retryable: options.retryable,
        audit: this.audit('bootstrap-state-changed', at),
      }),
    );
  }

  lookupSetupSession(token: string): SetupSession | undefined {
    const digest = this.tokens.digest(requireNonEmpty(token));
    const at = this.timestamp();
    return this.store.transaction(transaction => transaction.findSetupSession(digest, at));
  }

  revokeSetupSession(token: string, actorId?: string): boolean {
    const digest = this.tokens.digest(requireNonEmpty(token));
    const at = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.revokeSetupSession(digest, at, this.audit('setup-session-revoked', at, actorId)),
    );
  }

  issueNormalSession(
    principalId: string,
    sessionTtlMs: number,
    rotatedFromSessionId?: string,
  ): IssuedNormalSession {
    const actor = requireNonEmpty(principalId);
    const at = this.now();
    const issued = this.tokens.issueOpaqueToken();
    const session: NormalSession = {
      sessionId: this.tokens.issueIdentifier('session'),
      principalId: actor,
      issuedAt: at.toISOString(),
      expiresAt: expiresAt(at, sessionTtlMs),
      ...(rotatedFromSessionId ? { rotatedFromSessionId } : {}),
    };

    this.store.transaction(transaction =>
      transaction.insertNormalSession(
        { ...session, tokenDigest: issued.digest },
        this.audit('session-issued', session.issuedAt, actor, session.sessionId),
      ),
    );
    return { token: issued.token, session };
  }

  lookupNormalSession(token: string): NormalSession | undefined {
    const digest = this.tokens.digest(requireNonEmpty(token));
    const at = this.timestamp();
    return this.store.transaction(transaction => transaction.findNormalSession(digest, at));
  }

  revokeNormalSession(token: string, actorId?: string): boolean {
    const digest = this.tokens.digest(requireNonEmpty(token));
    const at = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.revokeNormalSession(digest, at, this.audit('session-revoked', at, actorId)),
    );
  }

  revokePrincipalSessions(principalId: string, actorId: string): number {
    const normalizedPrincipalId = requireNonEmpty(principalId);
    const normalizedActorId = requireNonEmpty(actorId);
    const revokedAt = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.revokeNormalSessionsForPrincipal(
        normalizedPrincipalId,
        revokedAt,
        this.audit('session-revoked', revokedAt, normalizedActorId, normalizedPrincipalId),
      ),
    );
  }

  rotateNormalSession(token: string, sessionTtlMs: number): IssuedNormalSession | undefined {
    const digest = this.tokens.digest(requireNonEmpty(token));
    const at = this.now();
    const occurredAt = at.toISOString();
    const issued = this.tokens.issueOpaqueToken();

    return this.store.transaction(transaction => {
      const current = transaction.findNormalSession(digest, occurredAt);
      if (!current) return undefined;

      const next: NormalSession = {
        sessionId: this.tokens.issueIdentifier('session'),
        principalId: current.principalId,
        issuedAt: occurredAt,
        expiresAt: expiresAt(at, sessionTtlMs),
        rotatedFromSessionId: current.sessionId,
      };
      const revoked = transaction.revokeNormalSession(
        digest,
        occurredAt,
        this.audit('session-rotated', occurredAt, current.principalId, current.sessionId),
      );
      if (!revoked) return undefined;
      transaction.insertNormalSession(
        { ...next, tokenDigest: issued.digest },
        this.audit('session-issued', occurredAt, next.principalId, next.sessionId),
      );
      return { token: issued.token, session: next };
    });
  }

  grantStorageManage(principalId: string, grantedBy: string): PermissionGrant {
    const principal = requireNonEmpty(principalId);
    const actor = requireNonEmpty(grantedBy);
    const at = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.grantPermission({
        principalId: principal,
        permission: STORAGE_MANAGE_PERMISSION,
        grantedAt: at,
        grantedBy: actor,
        audit: this.audit('permission-granted', at, actor, principal),
      }),
    );
  }

  revokeStorageManage(principalId: string, revokedBy: string): boolean {
    const principal = requireNonEmpty(principalId);
    const actor = requireNonEmpty(revokedBy);
    const at = this.timestamp();
    return this.store.transaction(transaction =>
      transaction.revokePermission({
        principalId: principal,
        permission: STORAGE_MANAGE_PERMISSION,
        revokedAt: at,
        revokedBy: actor,
        audit: this.audit('permission-revoked', at, actor, principal),
      }),
    );
  }

  canManageStorage(principalId: string): boolean {
    return this.store.transaction(transaction =>
      transaction.hasPermission(requireNonEmpty(principalId), STORAGE_MANAGE_PERMISSION),
    );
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

function requireNonEmpty(value: string): string {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error('Security-control input is required');
  }
  return normalized;
}

function issueAcceptedToken(
  token: string,
  tokens: SecurityTokenService,
): { token: string; digest: string } {
  const normalized = requireNonEmpty(token);
  return { token: normalized, digest: tokens.digest(normalized) };
}

function expiresAt(start: Date, ttlMs: number): string {
  if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
    throw new Error('Security-control TTL must be a positive integer');
  }
  return new Date(start.getTime() + ttlMs).toISOString();
}
