import { describe, expect, it } from 'vitest';
import { parseCodexModelListResult } from './local-cli-auth.service.js';

describe('Codex App Server model catalog projection', () => {
  it('uses only picker-visible account models and pins a deterministic revision', () => {
    const catalog = parseCodexModelListResult({
      data: [
        { id: 'gpt-account-default', isDefault: true, hidden: false },
        { model: 'gpt-account-option', hidden: false },
        { id: 'gpt-hidden', hidden: true },
        { id: 'gpt-account-option', hidden: false },
      ],
    });

    expect(catalog).toEqual({
      availableModels: ['gpt-account-default', 'gpt-account-option'],
      selectedModel: 'gpt-account-default',
      revision: expect.stringMatching(/^[a-f0-9]{64}$/u),
    });
    expect(parseCodexModelListResult({ data: [] })).toBeUndefined();
  });

  it('changes the revision when the account-visible catalog changes', () => {
    const first = parseCodexModelListResult({
      data: [{ id: 'gpt-a', isDefault: true }],
    });
    const second = parseCodexModelListResult({
      data: [{ id: 'gpt-a', isDefault: true }, { id: 'gpt-b' }],
    });

    expect(first?.revision).not.toBe(second?.revision);
  });
});
