import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeDriverRequirements,
} from './prompt-run-runtime-driver-requirements.js';

describe('PromptRunRuntimeDriverRequirements', () => {
  it('projects native driver requirements from prepared runtime material', () => {
    expect(PromptRunRuntimeDriverRequirements.from({
      handoffPackage: { id: 'handoff-1' },
      manifest: {
        mcps: [{ name: 'filesystem' }],
      },
    }).snapshot()).toEqual({
      requiresNativeHandoff: true,
      requiresNativeMcp: true,
    });
  });

  it('does not require native handoff or MCP support when material is absent', () => {
    const requirements = PromptRunRuntimeDriverRequirements.from({
      manifest: {},
    });

    expect(requirements.snapshot()).toEqual({
      requiresNativeHandoff: false,
      requiresNativeMcp: false,
    });
  });
});
