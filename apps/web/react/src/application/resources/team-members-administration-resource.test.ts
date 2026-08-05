import { describe, expect, it } from 'vitest';
import { parseTeamMembersAdministration } from './team-members-administration-resource.js';

describe('team member administration response boundary', () => {
  it('accepts only the bounded capability projection', () => {
    expect(
      parseTeamMembersAdministration({
        members: [
          {
            userId: 'member-1',
            displayName: '멤버',
            role: 'member',
            allowedRoleTransitions: ['observer'],
            canRemove: true,
          },
        ],
      }),
    ).toEqual({
      members: [
        {
          userId: 'member-1',
          displayName: '멤버',
          title: undefined,
          role: 'member',
          allowedRoleTransitions: ['observer'],
          canRemove: true,
        },
      ],
    });
  });

  it('rejects malformed roles instead of deriving an action locally', () => {
    expect(() =>
      parseTeamMembersAdministration({
        members: [
          {
            userId: 'member-1',
            role: 'administrator',
            allowedRoleTransitions: [],
            canRemove: false,
          },
        ],
      }),
    ).toThrow('멤버 목록 응답을 확인하지 못했습니다.');
  });
});
