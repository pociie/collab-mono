import type {
  TeamMemberAdministration,
  TeamMemberAdministrationSnapshot,
} from '@collab/feature-team-collaboration/inbound';
import type {
  TeamMemberAdministrationItemDto,
  TeamMembersAdministrationDto,
  TeamRoleDto,
} from './security-http.contracts.js';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import { authorizeTeamScope } from './request-authority.js';
import type { SecurityControlService } from './security-control.service.js';

export type MemberAdministrationFailure =
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'invalid'
  | 'conflict'
  | 'unavailable';

export type MemberAdministrationResult<T> =
  | { readonly outcome: 'available'; readonly value: T }
  | { readonly outcome: MemberAdministrationFailure };

export interface TeamMemberMutationLease {
  acquire(teamId: string): { release(): void } | undefined;
}

export class MemberAdministrationService {
  private readonly pendingMutations = new Map<string, Promise<void>>();

  constructor(
    private readonly sessions: AdminSecurityApplicationService,
    private readonly security: SecurityControlService,
    private readonly members: TeamMemberAdministration,
    private readonly mutationLease: TeamMemberMutationLease,
  ) {}

  async list(
    sessionToken: string | undefined,
    teamId: string,
  ): Promise<MemberAdministrationResult<TeamMembersAdministrationDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    const result = await this.members.list({ teamId, actorId: authority.principalId });
    if (!result.ok) return { outcome: mapFailure(result.failureCode) };
    return { outcome: 'available', value: project(result.team, authority.principalId) };
  }

  async changeRole(
    sessionToken: string | undefined,
    teamId: string,
    userId: string,
    role: unknown,
  ): Promise<MemberAdministrationResult<TeamMembersAdministrationDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    if (!safeIdentifier(userId) || !teamRole(role)) return { outcome: 'invalid' };
    let result;
    try {
      result = await this.serialized(teamId, async () => {
        // Invalidate cached authority before the external mutation. A provider
        // response loss may log the target out unnecessarily, but can never
        // leave stale role-bearing authority usable after a successful write.
        this.security.revokePrincipalSessions(userId, authority.principalId);
        return this.members.changeRole({
          teamId,
          actorId: authority.principalId,
          userId,
          role,
        });
      });
    } catch {
      return { outcome: 'unavailable' };
    }
    if (!result) return { outcome: 'conflict' };
    if (!result.ok) return { outcome: mapFailure(result.failureCode) };
    return { outcome: 'available', value: project(result.team, authority.principalId) };
  }

  async remove(
    sessionToken: string | undefined,
    teamId: string,
    userId: string,
  ): Promise<MemberAdministrationResult<void>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    if (!safeIdentifier(userId)) return { outcome: 'invalid' };
    let result;
    try {
      result = await this.serialized(teamId, async () => {
        this.security.revokePrincipalSessions(userId, authority.principalId);
        return this.members.remove({
          teamId,
          actorId: authority.principalId,
          userId,
        });
      });
    } catch {
      return { outcome: 'unavailable' };
    }
    if (!result) return { outcome: 'conflict' };
    if (!result.ok) return { outcome: mapFailure(result.failureCode) };
    return { outcome: 'available', value: undefined };
  }

  private async ownerAuthority(
    sessionToken: string | undefined,
    teamId: string,
  ): Promise<
    | { readonly outcome: 'available'; readonly principalId: string }
    | { readonly outcome: 'unauthenticated' | 'forbidden' | 'not-found' }
  > {
    const authority = await this.sessions.resolveBrowserAuthority(sessionToken);
    const decision = authorizeTeamScope(
      authority ?? { kind: 'public' },
      teamId,
      'owner',
      'team:write',
    );
    if (!decision.allowed) return { outcome: decision.reason };
    return { outcome: 'available', principalId: decision.principalId };
  }

  private async serialized<T>(teamId: string, operation: () => Promise<T>): Promise<T | undefined> {
    const previous = this.pendingMutations.get(teamId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>(resolve => {
      release = resolve;
    });
    const queued = previous.then(() => current);
    this.pendingMutations.set(teamId, queued);
    await previous;
    const lease = this.mutationLease.acquire(teamId);
    if (!lease) {
      release();
      if (this.pendingMutations.get(teamId) === queued) this.pendingMutations.delete(teamId);
      return undefined;
    }
    try {
      return await operation();
    } finally {
      try {
        lease.release();
      } catch {
        // The bounded lease expires fail-closed; release failure must not turn
        // a completed provider mutation into an unbounded error response.
      }
      release();
      if (this.pendingMutations.get(teamId) === queued) this.pendingMutations.delete(teamId);
    }
  }
}

const ROLES: readonly TeamRoleDto[] = ['owner', 'member', 'observer'];

function project(
  team: TeamMemberAdministrationSnapshot,
  actorId: string,
): TeamMembersAdministrationDto {
  const ownerCount = team.members.filter(member => member.role === 'owner').length;
  return {
    teamId: team.teamId,
    members: team.members.map(member => projectMember(member, actorId, ownerCount)),
  };
}

function projectMember(
  member: TeamMemberAdministrationSnapshot['members'][number],
  actorId: string,
  ownerCount: number,
): TeamMemberAdministrationItemDto {
  const soleOwner = member.role === 'owner' && ownerCount === 1;
  return {
    userId: member.userId,
    displayName: member.displayName,
    ...(member.title === undefined ? {} : { title: member.title }),
    role: member.role,
    allowedRoleTransitions: soleOwner ? [] : ROLES.filter(role => role !== member.role),
    canRemove: member.userId !== actorId && !soleOwner,
  };
}

function teamRole(value: unknown): value is TeamRoleDto {
  return value === 'owner' || value === 'member' || value === 'observer';
}

function safeIdentifier(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
}

function mapFailure(
  failure: 'invalid-input' | 'forbidden' | 'not-found' | 'conflict' | 'unavailable',
): MemberAdministrationFailure {
  return failure === 'invalid-input' ? 'invalid' : failure;
}
