import type {
  NegotiationResolutionAction,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import {
  CoordinationNegotiationSession,
} from '../../../../domain/coordination/index.js';

export type NegotiationResolution =
  | { outcome: 'missing' }
  | { outcome: 'resolved'; session: CoordinationNegotiationSessionRecord };

export type NegotiationResponseSubmission =
  | { outcome: 'missing' }
  | { outcome: 'submitted'; session: CoordinationNegotiationSessionRecord };

export class NegotiationRegistryService {
  private readonly sessions = new Map<string, CoordinationNegotiationSessionRecord>();

  open(session: CoordinationNegotiationSessionRecord): CoordinationNegotiationSessionRecord {
    this.sessions.set(session.id, session);
    return session;
  }

  get(id: string): CoordinationNegotiationSessionRecord | undefined {
    return this.sessions.get(id);
  }

  activeSessions(): readonly CoordinationNegotiationSessionRecord[] {
    return [...this.sessions.values()]
      .filter(session =>
        CoordinationNegotiationSession.from(session).state().acceptsResponse())
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  recentResolvedSessions(): readonly CoordinationNegotiationSessionRecord[] {
    return [...this.sessions.values()]
      .filter(session =>
        CoordinationNegotiationSession.from(session).state().appearsInRecentResolution())
      .sort((a, b) => (b.resolvedAt ?? b.updatedAt) - (a.resolvedAt ?? a.updatedAt))
      .slice(0, 8);
  }

  resolve(input: {
    sessionId: string;
    action?: NegotiationResolutionAction;
    rejected?: boolean;
    resolvedAt: number;
  }): NegotiationResolution {
    const current = this.sessions.get(input.sessionId);
    const session = current ? CoordinationNegotiationSession.from(current) : undefined;
    if (!session) return { outcome: 'missing' };
    const next = session.resolvedSession(input);
    if (!next) return { outcome: 'missing' };
    this.sessions.set(next.id, next);
    return { outcome: 'resolved', session: next };
  }

  submitResponse(input: {
    sessionId: string;
    responderId: string;
    response: unknown;
    submittedAt: number;
  }): NegotiationResponseSubmission {
    const current = this.sessions.get(input.sessionId);
    const session = current ? CoordinationNegotiationSession.from(current) : undefined;
    if (!session) return { outcome: 'missing' };
    const next = session.submittedSession(input);
    if (!next) return { outcome: 'missing' };
    this.sessions.set(next.id, next);
    return { outcome: 'submitted', session: next };
  }
}
