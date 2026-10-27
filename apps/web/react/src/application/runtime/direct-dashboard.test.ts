import { describe, expect, it } from 'vitest';
import type { AuthSessionDto } from '@collab/app-admin/inbound';
import {
  firstAvailableWorkspaceScope,
  shouldPromptForDirectStorageSetup,
} from './direct-dashboard.js';

describe('shouldPromptForDirectStorageSetup', () => {
  it('prompts only after both storage adapters are known to be unconfigured', () => {
    expect(shouldPromptForDirectStorageSetup(undefined)).toBe(false);
    expect(
      shouldPromptForDirectStorageSetup({
        configured: { obsidian: false, notion: false },
      }),
    ).toBe(true);
  });

  it('does not interrupt the dashboard when either storage adapter is configured', () => {
    expect(
      shouldPromptForDirectStorageSetup({
        configured: { obsidian: true, notion: false },
      }),
    ).toBe(false);
    expect(
      shouldPromptForDirectStorageSetup({
        configured: { obsidian: false, notion: true },
      }),
    ).toBe(false);
  });

  it('opens storage settings when status loading fails so recovery remains available', () => {
    expect(shouldPromptForDirectStorageSetup(undefined, true)).toBe(true);
  });
});

describe('firstAvailableWorkspaceScope', () => {
  it('selects only a storage-backed membership with a project', () => {
    const session: AuthSessionDto = {
      authenticated: true,
      user: { userId: 'user-1', displayName: 'User', activeTeamIds: ['empty', 'team-1'] },
      memberships: [
        { teamId: 'empty', role: 'member', projectIds: [] },
        { teamId: 'team-1', role: 'owner', projectIds: ['project-1'] },
      ],
      capabilities: { system: [], teams: [] },
      expiresAt: '2026-10-20T00:00:00.000Z',
    };

    expect(firstAvailableWorkspaceScope(session)).toEqual({
      userId: 'user-1',
      teamId: 'team-1',
      projectId: 'project-1',
    });
  });

  it('does not synthesize context for anonymous or project-less sessions', () => {
    expect(firstAvailableWorkspaceScope({ authenticated: false })).toBeUndefined();
    expect(
      firstAvailableWorkspaceScope({
        authenticated: true,
        user: { userId: 'user-1', displayName: 'User', activeTeamIds: ['team-1'] },
        memberships: [{ teamId: 'team-1', role: 'owner', projectIds: [] }],
        capabilities: { system: [], teams: [] },
        expiresAt: '2026-10-20T00:00:00.000Z',
      }),
    ).toBeUndefined();
  });
});
