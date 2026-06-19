import { describe, expect, it, vi } from 'vitest';
import {
  FoundTeamContract,
} from '../application/ports/inbound/found-team.js';
import {
  bindInbound,
} from '../application/ports/inbound/inbound-contract.js';

describe('Team inbound contract', () => {
  it('validates input before invoking the use case', () => {
    const conduct = vi.fn(input => input.id);
    const execute = bindInbound(FoundTeamContract, conduct);

    expect(() => execute({ id: '', name: 'Team' })).toThrow();
    expect(conduct).not.toHaveBeenCalled();

    expect(execute({
      id: 'team-1',
      name: 'Team One',
      handle: 'T1',
      founderUserId: 'user-1',
    })).toBe('team-1');
    expect(conduct).toHaveBeenCalledOnce();
  });
});
