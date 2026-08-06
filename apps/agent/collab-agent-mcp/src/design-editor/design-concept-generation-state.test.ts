import { describe, expect, it } from 'vitest';
import { composeDesignConceptGenerationState } from './design-concept-generation-state.js';

describe('design concept generation channel state', () => {
  it('keeps executable success while marking a missing image provider as partial', () => {
    expect(
      composeDesignConceptGenerationState({
        executable: { state: 'completed', resultCount: 6 },
        image: {
          state: 'unavailable',
          resultCount: 0,
          reason: 'image-generation-provider-not-configured',
        },
      }),
    ).toEqual({
      generationState: 'partial',
      generationReason: 'image-generation-provider-not-configured',
      generationChannels: {
        executable: { state: 'completed' },
        image: {
          state: 'unavailable',
          reason: 'image-generation-provider-not-configured',
        },
      },
    });
  });

  it('does not fabricate partial success when neither channel has a result', () => {
    expect(
      composeDesignConceptGenerationState({
        executable: { state: 'failed', resultCount: 0, reason: 'provider-failed' },
        image: { state: 'unavailable', resultCount: 0, reason: 'provider-unavailable' },
      }).generationState,
    ).toBe('failed');
  });

  it('completes only when both result channels complete', () => {
    expect(
      composeDesignConceptGenerationState({
        executable: { state: 'completed', resultCount: 4 },
        image: { state: 'completed', resultCount: 4 },
      }).generationState,
    ).toBe('completed');
  });
});
