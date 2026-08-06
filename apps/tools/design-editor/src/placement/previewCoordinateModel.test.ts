import { describe, expect, it } from 'vitest';
import {
  normalizeParentPointToPreviewViewport,
  type PreviewViewportGeometry,
} from './previewCoordinateModel';

describe('preview coordinate normalization', () => {
  it('maps parent coordinates through iframe scale without applying scroll to hit-test space', () => {
    const result = normalizeParentPointToPreviewViewport(
      { clientX: 250, clientY: 150 },
      geometry(),
    );

    expect(result).toEqual({
      ok: true,
      coordinate: {
        insideViewport: true,
        viewportPoint: { x: 300, y: 200 },
        documentPoint: { x: 420, y: 280 },
        normalizedPoint: { x: 0.5, y: 0.5 },
        layoutContextRevision: 12,
      },
    });
  });

  it('keeps an outside point identifiable while clamping its normalized intent point', () => {
    const result = normalizeParentPointToPreviewViewport({ clientX: 50, clientY: 350 }, geometry());

    expect(result).toMatchObject({
      ok: true,
      coordinate: {
        insideViewport: false,
        viewportPoint: { x: -100, y: 600 },
        normalizedPoint: { x: 0, y: 1 },
      },
    });
  });

  it('rejects non-finite pointers and invalid viewport geometry', () => {
    expect(
      normalizeParentPointToPreviewViewport({ clientX: Number.NaN, clientY: 100 }, geometry()),
    ).toEqual({ ok: false, reason: 'invalid-pointer-coordinate' });
    expect(
      normalizeParentPointToPreviewViewport(
        { clientX: 100, clientY: 100 },
        geometry({ frameWidth: 0 }),
      ),
    ).toEqual({ ok: false, reason: 'invalid-viewport-geometry' });
    expect(
      normalizeParentPointToPreviewViewport(
        { clientX: 100, clientY: 100 },
        geometry({ layoutContextRevision: 1.5 }),
      ),
    ).toEqual({ ok: false, reason: 'invalid-viewport-geometry' });
  });
});

function geometry(overrides: Partial<PreviewViewportGeometry> = {}): PreviewViewportGeometry {
  return {
    frameLeft: 100,
    frameTop: 50,
    frameWidth: 300,
    frameHeight: 200,
    viewportWidth: 600,
    viewportHeight: 400,
    scrollX: 120,
    scrollY: 80,
    layoutContextRevision: 12,
    ...overrides,
  };
}
