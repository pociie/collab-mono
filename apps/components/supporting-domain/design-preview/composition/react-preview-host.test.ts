import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  dispose: vi.fn(),
  installDesignPreviewHost: vi.fn(),
}));

vi.mock('react', () => ({
  useEffect(effect: () => void | (() => void)) {
    effect();
  },
}));

vi.mock('./browser-preview-host.js', () => ({
  installDesignPreviewHost: mocks.installDesignPreviewHost,
}));

import { DesignPreviewHost } from './react-preview-host.js';

describe('React preview host', () => {
  it('forwards registered drop zones and the renderer port to browser composition', () => {
    mocks.installDesignPreviewHost.mockReturnValue({
      appId: 'dashboard',
      dispose: mocks.dispose,
    });
    const dropZones = [
      {
        id: 'graph-slot',
        selector: '[data-slot="graph"]',
        targetKind: 'slot' as const,
        accepts: ['graph-recipe'],
        modes: ['replace' as const],
      },
    ];
    const variantRenderer = {
      listComponentRecipes: vi.fn(() => []),
      verifyCandidateHash: vi.fn(() => false),
      reportPlacement: vi.fn(),
    };

    DesignPreviewHost({
      appId: 'dashboard',
      allowedOrigins: ['http://editor.local'],
      dropZones,
      variantRenderer,
    });

    expect(mocks.installDesignPreviewHost).toHaveBeenCalledWith(
      expect.objectContaining({
        appId: 'dashboard',
        dropZones,
        variantRenderer,
      }),
    );
  });
});
