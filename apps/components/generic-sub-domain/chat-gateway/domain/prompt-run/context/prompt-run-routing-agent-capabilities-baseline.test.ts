import { describe, expect, it } from 'vitest';
import { agentCapabilitiesFor } from './prompt-run-routing-agent-capabilities.js';

function modelTierFor(preferredModel: string): string | undefined {
  return agentCapabilitiesFor(
    {
      modelAuth: [],
      entries: [
        {
          agent: {
            id: `agent-${preferredModel}`,
            tier: 'team',
            scope: ['runtime'],
          },
          policy: {
            requiresApproval: false,
            preferredModel,
          },
        },
      ],
    },
    undefined,
  )[0]?.modelTier;
}

describe('prompt-run routing agent capability compatibility baseline', () => {
  it.each(['gpt-5-mini', 'GPT-5-MINI', 'nonmini-compatibility-model'])(
    'classifies the literal case-insensitive mini substring in %s as small',
    preferredModel => {
      expect(modelTierFor(preferredModel)).toBe('small');
    },
  );

  it.each(['gpt-5-nano', 'gpt-5.5', 'min-i-model'])(
    'keeps %s at the default tier when the mini substring is absent',
    preferredModel => {
      expect(modelTierFor(preferredModel)).toBe('default');
    },
  );
});
