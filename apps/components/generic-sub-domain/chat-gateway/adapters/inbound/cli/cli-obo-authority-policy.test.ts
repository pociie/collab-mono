import { describe, expect, it, vi } from 'vitest';
import {
  CLI_OBO_AUTHORITY_REQUIRED_EXIT_CODE,
  rejectCliWithoutOboAuthority,
} from './cli-obo-authority-policy.js';

describe('CLI OBO authority policy', () => {
  it('fails closed with a stable code instead of borrowing ambient socket authority', () => {
    const output = { write: vi.fn() };
    expect(rejectCliWithoutOboAuthority(output)).toBe(CLI_OBO_AUTHORITY_REQUIRED_EXIT_CODE);
    expect(output.write).toHaveBeenCalledWith(
      'auth.unauthenticated: a verified browser OBO session is required; CLI execution is disabled.\n',
    );
  });
});
