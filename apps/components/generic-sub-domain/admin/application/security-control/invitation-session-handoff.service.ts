import type { TeamInvitationRedemptionClaim } from '@collab/feature-team-collaboration/inbound';
import type { NormalSession, SecurityAuditEvent } from '../../domain/security-control/index.js';
import type { ControlStore } from './ports/control-store.js';
import type { SecretStore } from './ports/secret-store.js';
import type { SecurityTokenService } from './ports/security-token-service.js';

export interface InvitationSessionHandoff {
  readonly redemptionId: string;
  readonly principalId: string;
  readonly claim: TeamInvitationRedemptionClaim;
  readonly token: string;
  readonly session: NormalSession;
}

export class InvitationSessionHandoffService {
  constructor(
    private readonly store: ControlStore,
    private readonly secrets: SecretStore,
    private readonly tokens: SecurityTokenService,
    private readonly sessionTtlMs: number,
    private readonly now: () => Date = () => new Date(),
  ) {}

  read(code: string, clientKey: string): InvitationSessionHandoff | undefined {
    const at = this.now().toISOString();
    const handoff = this.store.transaction(transaction =>
      transaction.readTerminalSessionHandoff('invitation', this.tokens.digest(code), at),
    );
    if (!handoff) return undefined;
    try {
      const metadata = this.secrets.metadata(handoff.secretReference);
      if (metadata?.purpose !== `terminal-handoff:invitation:${handoff.subjectId}`) {
        return undefined;
      }
      const payload = invitationHandoffPayload(this.secrets.read(handoff.secretReference));
      const session = this.store.transaction(transaction =>
        transaction.findNormalSession(this.tokens.digest(payload.sessionToken), at),
      );
      if (
        payload.redemptionId !== handoff.subjectId ||
        payload.principalId !== handoff.principalId ||
        payload.claim.redemptionId !== handoff.subjectId ||
        payload.claim.prospectiveUserId !== handoff.principalId ||
        payload.sessionId !== handoff.session.sessionId ||
        payload.clientKeyDigest !== this.tokens.digest(clientKey) ||
        session?.sessionId !== handoff.session.sessionId
      ) {
        return undefined;
      }
      return {
        redemptionId: payload.redemptionId,
        principalId: payload.principalId,
        claim: payload.claim,
        token: payload.sessionToken,
        session: handoff.session,
      };
    } catch {
      return undefined;
    }
  }

  prepare(
    code: string,
    claim: TeamInvitationRedemptionClaim,
    clientKey: string,
  ): InvitationSessionHandoff | undefined {
    const existing = this.read(code, clientKey);
    if (existing) return existing.redemptionId === claim.redemptionId ? existing : undefined;

    const at = this.now();
    const issuedAt = at.toISOString();
    const expiresAt = expiry(at, this.sessionTtlMs);
    const issued = this.tokens.issueOpaqueToken();
    const session: NormalSession = {
      sessionId: this.tokens.issueIdentifier('session'),
      principalId: claim.prospectiveUserId,
      issuedAt,
      expiresAt,
    };
    const secret = this.secrets.store({
      purpose: `terminal-handoff:invitation:${claim.redemptionId}`,
      value: JSON.stringify({
        version: 1,
        kind: 'invitation',
        redemptionId: claim.redemptionId,
        principalId: claim.prospectiveUserId,
        sessionId: session.sessionId,
        sessionToken: issued.token,
        clientKeyDigest: this.tokens.digest(clientKey),
        inviteId: claim.inviteId,
        teamId: claim.teamId,
        displayName: claim.displayName,
        role: claim.role,
        ...(claim.title === undefined ? {} : { title: claim.title }),
        claimedAt: claim.claimedAt,
      }),
    });

    let persisted = false;
    try {
      persisted = this.store.transaction(transaction =>
        transaction.persistTerminalSessionHandoff({
          kind: 'invitation',
          lookupDigest: this.tokens.digest(code),
          subjectId: claim.redemptionId,
          principalId: claim.prospectiveUserId,
          secretReference: secret,
          normalSession: { ...session, tokenDigest: issued.digest },
          createdAt: issuedAt,
          expiresAt,
          audit: this.audit(claim.prospectiveUserId, session.sessionId, issuedAt),
        }),
      );
    } catch (error) {
      this.secrets.remove(secret);
      throw error;
    }
    if (!persisted) {
      this.secrets.remove(secret);
      return this.read(code, clientKey);
    }
    return {
      redemptionId: claim.redemptionId,
      principalId: claim.prospectiveUserId,
      claim,
      token: issued.token,
      session,
    };
  }

  private audit(principalId: string, sessionId: string, occurredAt: string): SecurityAuditEvent {
    return {
      eventId: this.tokens.issueIdentifier('audit'),
      type: 'session-issued',
      actorId: principalId,
      subjectId: sessionId,
      occurredAt,
    };
  }
}

interface InvitationHandoffPayload {
  readonly redemptionId: string;
  readonly principalId: string;
  readonly sessionId: string;
  readonly sessionToken: string;
  readonly clientKeyDigest: string;
  readonly claim: TeamInvitationRedemptionClaim;
}

function invitationHandoffPayload(value: string): InvitationHandoffPayload {
  const parsed = JSON.parse(value) as Record<string, unknown>;
  if (
    parsed.version !== 1 ||
    parsed.kind !== 'invitation' ||
    !safeText(parsed.redemptionId) ||
    !safeText(parsed.principalId) ||
    !safeText(parsed.sessionId) ||
    !safeText(parsed.sessionToken) ||
    !safeText(parsed.clientKeyDigest) ||
    !safeText(parsed.inviteId) ||
    !safeText(parsed.teamId) ||
    !safeText(parsed.displayName) ||
    (parsed.role !== 'member' && parsed.role !== 'observer') ||
    !safeText(parsed.claimedAt) ||
    (parsed.title !== undefined && !safeText(parsed.title))
  ) {
    throw new Error('Invitation terminal handoff is unavailable');
  }
  return {
    redemptionId: parsed.redemptionId,
    principalId: parsed.principalId,
    sessionId: parsed.sessionId,
    sessionToken: parsed.sessionToken,
    clientKeyDigest: parsed.clientKeyDigest,
    claim: {
      redemptionId: parsed.redemptionId,
      inviteId: parsed.inviteId,
      teamId: parsed.teamId,
      prospectiveUserId: parsed.principalId,
      displayName: parsed.displayName,
      role: parsed.role,
      ...(parsed.title === undefined ? {} : { title: parsed.title }),
      claimedAt: parsed.claimedAt,
    },
  };
}

function safeText(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= 512;
}

function expiry(start: Date, ttlMs: number): string {
  if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
    throw new Error('Invitation terminal handoff TTL is invalid');
  }
  return new Date(start.getTime() + ttlMs).toISOString();
}
