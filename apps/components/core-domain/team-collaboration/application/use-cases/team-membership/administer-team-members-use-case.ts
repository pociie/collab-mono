import {
  MemberNotFoundError,
  SoleOwnerDepartureError,
  memberDeparted,
  roleReassigned,
  type Team,
} from '../../../domain/team/team.js';
import { isOwner } from '../../../domain/team/team-policy.js';
import type {
  TeamMemberAdministration,
  TeamMemberAdministrationResult,
  TeamMemberAdministrationSnapshot,
} from '../../ports/inbound/team-member-administration.js';
import {
  TeamMemberAdministrationStoreError,
  type TeamMemberAdministrationStore,
} from '../../ports/outbound/team-member-administration-store.js';

const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function createTeamMemberAdministrationUseCase(
  store: TeamMemberAdministrationStore,
): TeamMemberAdministration {
  const pending = new Map<string, Promise<void>>();

  const serialized = async <T>(teamId: string, operation: () => Promise<T>): Promise<T> => {
    const previous = pending.get(teamId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>(resolve => {
      release = resolve;
    });
    const queued = previous.then(() => current);
    pending.set(teamId, queued);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (pending.get(teamId) === queued) pending.delete(teamId);
    }
  };

  const loadAuthorized = async (
    teamId: string,
    actorId: string,
  ): Promise<TeamMemberAdministrationResult> => {
    if (!identifier(teamId) || !identifier(actorId))
      return { ok: false, failureCode: 'invalid-input' };
    try {
      const snapshot = await store.readTeam(teamId);
      if (!snapshot) return { ok: false, failureCode: 'not-found' };
      if (!isOwner(asDomainTeam(snapshot), actorId)) return { ok: false, failureCode: 'forbidden' };
      return { ok: true, team: snapshot };
    } catch (error) {
      return storeFailure(error);
    }
  };

  return {
    async list({ teamId, actorId }) {
      return loadAuthorized(teamId, actorId);
    },

    async changeRole({ teamId, actorId, userId, role }) {
      if (!identifier(userId) || !roleValue(role)) {
        return { ok: false, failureCode: 'invalid-input' };
      }
      return serialized(teamId, async () => {
        const current = await loadAuthorized(teamId, actorId);
        if (!current.ok) return current;
        try {
          roleReassigned(asDomainTeam(current.team), userId, role);
          await store.updateRole(teamId, userId, role);
          const next = await store.readTeam(teamId);
          return next
            ? { ok: true as const, team: next }
            : { ok: false as const, failureCode: 'unavailable' as const };
        } catch (error) {
          return domainOrStoreFailure(error);
        }
      });
    },

    async remove({ teamId, actorId, userId }) {
      if (!identifier(userId)) return { ok: false, failureCode: 'invalid-input' };
      return serialized(teamId, async () => {
        const current = await loadAuthorized(teamId, actorId);
        if (!current.ok) return current;
        if (!current.team.members.some(member => member.userId === userId)) return current;
        try {
          memberDeparted(asDomainTeam(current.team), userId);
          await store.removeMember(teamId, userId);
          const next = await store.readTeam(teamId);
          return next
            ? { ok: true as const, team: next }
            : { ok: false as const, failureCode: 'unavailable' as const };
        } catch (error) {
          return domainOrStoreFailure(error);
        }
      });
    },
  };
}

function asDomainTeam(snapshot: TeamMemberAdministrationSnapshot): Team {
  return {
    id: snapshot.teamId,
    name: snapshot.teamId,
    handle: snapshot.teamId,
    status: 'active',
    memberships: snapshot.members.map(member => ({
      userId: member.userId,
      role: member.role,
      ...(member.title === undefined ? {} : { title: member.title }),
      enrolledAt: member.enrolledAt,
    })),
    customWorkAreas: [],
  };
}

function identifier(value: string): boolean {
  return IDENTIFIER_PATTERN.test(value);
}

function roleValue(value: unknown): value is 'owner' | 'member' | 'observer' {
  return value === 'owner' || value === 'member' || value === 'observer';
}

function domainOrStoreFailure(error: unknown): TeamMemberAdministrationResult {
  if (error instanceof SoleOwnerDepartureError) return { ok: false, failureCode: 'conflict' };
  if (error instanceof MemberNotFoundError) return { ok: false, failureCode: 'not-found' };
  return storeFailure(error);
}

function storeFailure(error: unknown): TeamMemberAdministrationResult {
  if (error instanceof TeamMemberAdministrationStoreError) {
    return { ok: false, failureCode: error.failureCode };
  }
  return { ok: false, failureCode: 'unavailable' };
}
