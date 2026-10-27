import { describe, expect, it } from 'vitest';
import type { AuthSessionDto } from '@collab/app-admin/inbound';
import { hasRuntimeStorageManagementAccess } from './session-authority.js';

const storageManager: AuthSessionDto = {
  authenticated: true,
  user: { userId: 'owner-1', displayName: 'Owner', activeTeamIds: [] },
  memberships: [],
  capabilities: { system: ['storage:manage'], teams: [] },
  expiresAt: '2026-10-20T00:00:00.000Z',
};

describe('hasRuntimeStorageManagementAccess', () => {
  it('allows the auth-free direct dashboard to configure storage', () => {
    expect(hasRuntimeStorageManagementAccess({ authenticated: false }, true)).toBe(true);
  });

  it('keeps normal runtime storage settings behind the server capability', () => {
    expect(hasRuntimeStorageManagementAccess({ authenticated: false }, false)).toBe(false);
    expect(hasRuntimeStorageManagementAccess(storageManager, false)).toBe(true);
  });
});
