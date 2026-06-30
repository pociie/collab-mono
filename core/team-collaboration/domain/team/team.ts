import type { MemberRole, TeamStatus } from './team-role.js';

export type Membership = {
  readonly userId: string;
  readonly role: MemberRole;
  readonly title?: string;   // 직함: "Product Designer", "API Reviewer" (권한과 무관)
  readonly enrolledAt: Date;
};

export type WorkArea = {
  readonly id: string;
  readonly label: string;    // "기획 · Plan"
  readonly desc: string;
};

export type Team = {
  readonly id: string;
  readonly name: string;
  readonly handle: string;          // 짧은 표시명: "PT", "PA"
  readonly color?: string;          // 팀 대표 색상 (#hex)
  readonly language?: string;       // 팀 주 사용 언어: "한국어", "English"
  readonly status: TeamStatus;
  readonly memberships: ReadonlyArray<Membership>;
  readonly customWorkAreas: ReadonlyArray<WorkArea>;
};

// ── Domain Errors ─────────────────────────────────────────────────────────────

export class MemberAlreadyEnrolledError extends Error {
  constructor(userId: string) {
    super(`Member already enrolled: ${userId}`);
    this.name = 'MemberAlreadyEnrolledError';
  }
}

export class MemberNotFoundError extends Error {
  constructor(userId: string) {
    super(`Member not found: ${userId}`);
    this.name = 'MemberNotFoundError';
  }
}

export class SoleOwnerDepartureError extends Error {
  constructor() {
    super('Cannot depart or reassign the sole owner of the team');
    this.name = 'SoleOwnerDepartureError';
  }
}

export class WorkAreaAlreadyExistsError extends Error {
  constructor(areaId: string) {
    super(`Work area already exists: ${areaId}`);
    this.name = 'WorkAreaAlreadyExistsError';
  }
}

export class WorkAreaNotFoundError extends Error {
  constructor(areaId: string) {
    super(`Work area not found: ${areaId}`);
    this.name = 'WorkAreaNotFoundError';
  }
}

// ── Domain Functions ──────────────────────────────────────────────────────────

export const teamFounded = (
  id: string,
  name: string,
  handle: string,
  founderUserId: string,
  options?: { color?: string; language?: string },
): Team => ({
  id,
  name,
  handle,
  color: options?.color,
  language: options?.language,
  status: 'active',
  memberships: [{ userId: founderUserId, role: 'owner', enrolledAt: new Date() }],
  customWorkAreas: [],
});

export const memberEnrolled = (
  team: Team,
  userId: string,
  role: MemberRole,
  enrolledAt: Date,
  title?: string,
): Team => {
  if (team.memberships.some(m => m.userId === userId)) {
    throw new MemberAlreadyEnrolledError(userId);
  }
  return {
    ...team,
    memberships: [...team.memberships, { userId, role, title, enrolledAt }],
  };
};

export const memberDeparted = (team: Team, userId: string): Team => {
  const membership = team.memberships.find(m => m.userId === userId);
  if (!membership) throw new MemberNotFoundError(userId);
  const remainingOwners = team.memberships.filter(
    m => m.userId !== userId && m.role === 'owner',
  );
  if (membership.role === 'owner' && remainingOwners.length === 0) {
    throw new SoleOwnerDepartureError();
  }
  return {
    ...team,
    memberships: team.memberships.filter(m => m.userId !== userId),
  };
};

export const roleReassigned = (
  team: Team,
  userId: string,
  role: MemberRole,
): Team => {
  const membership = team.memberships.find(m => m.userId === userId);
  if (!membership) throw new MemberNotFoundError(userId);
  if (membership.role === 'owner' && role !== 'owner') {
    const otherOwners = team.memberships.filter(
      m => m.userId !== userId && m.role === 'owner',
    );
    if (otherOwners.length === 0) throw new SoleOwnerDepartureError();
  }
  return {
    ...team,
    memberships: team.memberships.map(m =>
      m.userId === userId ? { ...m, role } : m,
    ),
  };
};

export const teamArchived = (team: Team): Team => {
  if (team.status === 'archived') return team;
  return { ...team, status: 'archived' };
};

export const workAreaAdded = (
  team: Team,
  id: string,
  area: Omit<WorkArea, 'id'>,
): Team => {
  if (team.customWorkAreas.some(w => w.id === id)) {
    throw new WorkAreaAlreadyExistsError(id);
  }
  return {
    ...team,
    customWorkAreas: [...team.customWorkAreas, { id, ...area }],
  };
};

export const workAreaRemoved = (team: Team, areaId: string): Team => {
  if (!team.customWorkAreas.some(w => w.id === areaId)) {
    throw new WorkAreaNotFoundError(areaId);
  }
  return {
    ...team,
    customWorkAreas: team.customWorkAreas.filter(w => w.id !== areaId),
  };
};
