import { beforeEach, describe, expect, it, vi } from 'vitest';

const { httpJson, httpVoid } = vi.hoisted(() => ({
  httpJson: vi.fn(),
  httpVoid: vi.fn(),
}));

vi.mock('@/application/http/http-client.js', () => ({ httpJson, httpVoid }));

import { QueryClient } from '@tanstack/react-query';
import {
  changeTeamMember,
  clearForbiddenTeamMembers,
  removeTeamMember,
} from './manage-team-members.js';

describe('team member administration commands', () => {
  beforeEach(() => {
    httpJson.mockReset();
    httpVoid.mockReset();
  });

  it('sends only the selected server-projected role', async () => {
    httpJson.mockResolvedValue({});
    await changeTeamMember('team / alpha', 'member / one', 'observer');

    expect(httpJson).toHaveBeenCalledWith(
      '/admin/teams/team%20%2F%20alpha/members/member%20%2F%20one',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ role: 'observer' }) }),
    );
  });

  it('uses the idempotent delete route without a sensitive request body', async () => {
    httpVoid.mockResolvedValue(undefined);
    await removeTeamMember('team-1', 'member-1');

    expect(httpVoid).toHaveBeenCalledWith(
      '/admin/teams/team-1/members/member-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(httpVoid.mock.calls[0]?.[1]).not.toHaveProperty('body');
  });

  it('cancels and removes the exact protected member query on capability loss', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['team-members-administration', 'team-1'], { members: [] });
    queryClient.setQueryData(['team-members-administration', 'team-2'], { members: [] });

    await clearForbiddenTeamMembers(queryClient, 'team-1');

    expect(queryClient.getQueryData(['team-members-administration', 'team-1'])).toBeUndefined();
    expect(queryClient.getQueryData(['team-members-administration', 'team-2'])).toEqual({
      members: [],
    });
  });
});
