import { AsyncLocalStorage } from 'node:async_hooks';

export type VerifiedTeamRole = 'owner' | 'member' | 'observer';

export interface VerifiedTeamMembership {
  readonly teamId: string;
  readonly role: VerifiedTeamRole;
  readonly projectIds: readonly string[];
}

export interface VerifiedSocketSubject {
  readonly principalId: string;
  readonly memberships: readonly VerifiedTeamMembership[];
  readonly expiresAt: string;
}

export interface SocketRequestAuthority extends VerifiedSocketSubject {
  readonly opaqueSession: string;
}

export class OutboundAuthorityUnavailableError extends Error {
  constructor() {
    super('internal.unavailable');
    this.name = 'OutboundAuthorityUnavailableError';
  }
}

const requestAuthority = new AsyncLocalStorage<SocketRequestAuthority>();

export function runWithSocketRequestAuthority<T>(
  authority: SocketRequestAuthority,
  work: () => T,
): T {
  return requestAuthority.run(freezeAuthority(authority), work);
}

export function requireSocketRequestAuthority(): SocketRequestAuthority {
  const authority = requestAuthority.getStore();
  if (!authority) throw new OutboundAuthorityUnavailableError();
  return authority;
}

function freezeAuthority(authority: SocketRequestAuthority): SocketRequestAuthority {
  return Object.freeze({
    opaqueSession: authority.opaqueSession,
    principalId: authority.principalId,
    expiresAt: authority.expiresAt,
    memberships: Object.freeze(
      authority.memberships.map(membership =>
        Object.freeze({
          teamId: membership.teamId,
          role: membership.role,
          projectIds: Object.freeze([...membership.projectIds]),
        }),
      ),
    ),
  });
}
