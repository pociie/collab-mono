import { describe, expect, it, vi } from 'vitest';
import { attemptOptionalVariantProposal } from './optionalVariantProposal';

const input = {
  brief: { schemaVersion: 'design-editor/ideation-brief/v1' } as never,
  target: { nodeId: 'runtime-static-correlation' },
  requestedControlIds: ['correlation-chart-grid-opacity'],
  directions: [] as never[],
  countPlan: {
    targetCount: 4,
    batchSize: 4,
    maxRegenerationRounds: 1 as const,
    reason: 'default-balanced' as const,
  },
};

describe('optional executable variant proposal', () => {
  it('preserves the proposal when local structured prompting succeeds', async () => {
    const proposal = {
      schemaVersion: 'design-editor/variant-control-proposal/v1' as const,
      variants: [
        {
          directionId: 'direction-core',
          title: 'Readable grid',
          summary: 'Raises the grid contrast.',
          controlProposals: [{ controlId: 'correlation-chart-grid-opacity', value: 0.8 }],
        },
      ],
    };
    const runner = vi.fn().mockResolvedValue(proposal);

    await expect(attemptOptionalVariantProposal(input, runner)).resolves.toEqual({
      status: 'available',
      proposal,
    });
  });

  it('keeps image generation eligible when local structured prompting fails', async () => {
    const runner = vi.fn().mockRejectedValue(new Error('unsupported local Codex model'));

    await expect(attemptOptionalVariantProposal(input, runner)).resolves.toEqual({
      status: 'unavailable',
      reason: 'unsupported local Codex model',
    });
  });
});
