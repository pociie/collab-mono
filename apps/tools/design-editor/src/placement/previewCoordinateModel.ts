import type { NormalizedPoint } from './variantPlacementModel';

export type ParentPointerPoint = {
  clientX: number;
  clientY: number;
};

export type PreviewViewportGeometry = {
  frameLeft: number;
  frameTop: number;
  frameWidth: number;
  frameHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  scrollX: number;
  scrollY: number;
  layoutContextRevision: number;
};

export type PreviewCoordinate = {
  insideViewport: boolean;
  viewportPoint: { x: number; y: number };
  documentPoint: { x: number; y: number };
  normalizedPoint: NormalizedPoint;
  layoutContextRevision: number;
};

export type PreviewCoordinateResult =
  | { ok: true; coordinate: PreviewCoordinate }
  | {
      ok: false;
      reason: 'invalid-pointer-coordinate' | 'invalid-viewport-geometry';
    };

/**
 * Converts a pointer owned by the editor document into iframe viewport space.
 *
 * `frameWidth/frameHeight` are the iframe's rendered dimensions while
 * `viewportWidth/viewportHeight` are the preview viewport's CSS dimensions.
 * Their ratio accounts for parent transforms and preview scaling. Scroll is
 * intentionally applied only to documentPoint; hit-testing uses viewportPoint.
 */
export function normalizeParentPointToPreviewViewport(
  pointer: ParentPointerPoint,
  geometry: PreviewViewportGeometry,
): PreviewCoordinateResult {
  if (!finite(pointer.clientX) || !finite(pointer.clientY)) {
    return { ok: false, reason: 'invalid-pointer-coordinate' };
  }
  if (!validGeometry(geometry)) {
    return { ok: false, reason: 'invalid-viewport-geometry' };
  }

  const x = (pointer.clientX - geometry.frameLeft) * (geometry.viewportWidth / geometry.frameWidth);
  const y =
    (pointer.clientY - geometry.frameTop) * (geometry.viewportHeight / geometry.frameHeight);
  const insideViewport =
    x >= 0 && y >= 0 && x <= geometry.viewportWidth && y <= geometry.viewportHeight;

  return {
    ok: true,
    coordinate: {
      insideViewport,
      viewportPoint: { x, y },
      documentPoint: {
        x: x + geometry.scrollX,
        y: y + geometry.scrollY,
      },
      normalizedPoint: {
        x: clampUnit(x / geometry.viewportWidth),
        y: clampUnit(y / geometry.viewportHeight),
      },
      layoutContextRevision: geometry.layoutContextRevision,
    },
  };
}

function validGeometry(geometry: PreviewViewportGeometry): boolean {
  return (
    finite(geometry.frameLeft) &&
    finite(geometry.frameTop) &&
    finite(geometry.frameWidth) &&
    finite(geometry.frameHeight) &&
    finite(geometry.viewportWidth) &&
    finite(geometry.viewportHeight) &&
    finite(geometry.scrollX) &&
    finite(geometry.scrollY) &&
    geometry.frameWidth > 0 &&
    geometry.frameHeight > 0 &&
    geometry.viewportWidth > 0 &&
    geometry.viewportHeight > 0 &&
    Number.isSafeInteger(geometry.layoutContextRevision) &&
    geometry.layoutContextRevision >= 0
  );
}

function finite(value: number): boolean {
  return Number.isFinite(value);
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}
