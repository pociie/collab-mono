import { describe, expect, it } from 'vitest';
import { createPreviewLayoutContextKey } from './layout-context-key.js';

const base = {
  documentSize: { width: 1440, height: 1200 },
  zones: [
    {
      id: 'graph',
      rect: { top: 20, left: 30, width: 400, height: 300 },
    },
    {
      id: 'table',
      rect: { top: 350, left: 30, width: 600, height: 420 },
    },
  ],
};

describe('preview placement layout context key', () => {
  it('is stable across declaration order and sub-pixel noise below the tracked precision', () => {
    expect(
      createPreviewLayoutContextKey({
        ...base,
        zones: [
          {
            ...base.zones[1],
            rect: { ...base.zones[1].rect, width: 600.00001 },
          },
          base.zones[0],
        ],
      }),
    ).toBe(createPreviewLayoutContextKey(base));
  });

  it('changes when a registered zone appears, moves, or changes size', () => {
    const original = createPreviewLayoutContextKey(base);

    expect(
      createPreviewLayoutContextKey({
        ...base,
        zones: [{ id: 'graph', rect: null }, base.zones[1]],
      }),
    ).not.toBe(original);
    expect(
      createPreviewLayoutContextKey({
        ...base,
        zones: [{ ...base.zones[0], rect: { ...base.zones[0].rect, top: 21 } }, base.zones[1]],
      }),
    ).not.toBe(original);
  });
});
