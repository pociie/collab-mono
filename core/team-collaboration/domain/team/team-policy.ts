import type { Team, Membership } from './team.js';

export const isOwner = (team: Team, userId: string): boolean =>
  team.memberships.some(m => m.userId === userId && m.role === 'owner');

export const memberOf = (team: Team, userId: string): Membership | undefined =>
  team.memberships.find(m => m.userId === userId);

export const hasMinimumStaff = (team: Team): boolean =>
  team.memberships.filter(m => m.role === 'owner').length >= 1;

export const canEnrollMember = (team: Team, userId: string): boolean =>
  team.status === 'active' && !team.memberships.some(m => m.userId === userId);
