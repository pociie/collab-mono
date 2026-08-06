export const PREVIEW_HIT_TEST_COORDINATE_SPACE = 'preview-viewport';

export type PreviewDropMode = 'replace' | 'inside' | 'before' | 'after';

export type PreviewDropZone = {
  id: string;
  selector: string;
  targetKind: 'component' | 'container' | 'slot';
  accepts: string[];
  modes: PreviewDropMode[];
};

export type PreviewDropTarget = {
  zoneId: string;
  selector: string;
  mode: PreviewDropMode;
  compatible: boolean;
  reason?: string;
};

export type PreviewHitTestPoint = {
  x: number;
  y: number;
  coordinateSpace: typeof PREVIEW_HIT_TEST_COORDINATE_SPACE;
};

export type PreviewHitTestCandidate = {
  kind: 'executable-variant' | 'image-concept' | 'recipe' | 'component-recipe';
  requiredCapability: string;
};

export type PreviewDropZoneRect = {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
};

export type PreviewDropZoneSnapshot = {
  zone: PreviewDropZone;
  rect: PreviewDropZoneRect;
};

export type PreviewHitTestResult = {
  point: PreviewHitTestPoint;
  layoutContextRevision: number;
  target?: PreviewDropTarget;
  reason?: string;
};

export type PlacementIntent = {
  mode: PreviewDropMode;
  containerTargetId: string;
  anchorTargetId?: string;
  normalizedPoint: {
    x: number;
    y: number;
  };
  siblingHint?: string;
  requiredCapability: string;
  layoutContextRevision: number;
};

export type PreviewDropZoneHitTestInput = {
  point: PreviewHitTestPoint;
  candidate: PreviewHitTestCandidate;
  mode: PreviewDropMode;
  requestedLayoutContextRevision?: number;
  layoutContextRevision: number;
  snapshots: PreviewDropZoneSnapshot[];
};

export function hitTestPreviewDropZones(input: PreviewDropZoneHitTestInput): PreviewHitTestResult {
  const baseResult = {
    point: input.point,
    layoutContextRevision: input.layoutContextRevision,
  };

  if (!isFinitePoint(input.point)) {
    return {
      ...baseResult,
      reason: 'invalid-preview-viewport-point',
    };
  }

  if (
    input.requestedLayoutContextRevision !== undefined &&
    input.requestedLayoutContextRevision !== input.layoutContextRevision
  ) {
    return {
      ...baseResult,
      reason: 'layout-context-revision-mismatch',
    };
  }

  const containing = input.snapshots
    .filter(snapshot => containsPoint(snapshot.rect, input.point))
    .sort(compareDropZoneSnapshots);
  if (containing.length === 0) {
    return {
      ...baseResult,
      reason: 'no-registered-drop-zone-at-point',
    };
  }

  const compatible = containing.find(
    ({ zone }) =>
      zone.accepts.includes(input.candidate.requiredCapability) && zone.modes.includes(input.mode),
  );
  if (compatible) {
    return {
      ...baseResult,
      target: createDropTarget(compatible.zone, input.mode, true),
    };
  }

  const nearest = containing[0]!;
  const capabilityAccepted = nearest.zone.accepts.includes(input.candidate.requiredCapability);
  const reason = capabilityAccepted
    ? 'drop-zone-does-not-support-mode'
    : 'drop-zone-does-not-accept-capability';

  return {
    ...baseResult,
    target: createDropTarget(nearest.zone, input.mode, false, reason),
    reason,
  };
}

export function createPlacementIntent(
  result: PreviewHitTestResult,
  candidate: PreviewHitTestCandidate,
  snapshots: PreviewDropZoneSnapshot[],
): PlacementIntent | undefined {
  if (!result.target?.compatible) return undefined;
  const snapshot = snapshots.find(({ zone }) => zone.id === result.target?.zoneId);
  if (!snapshot || snapshot.rect.width <= 0 || snapshot.rect.height <= 0) {
    return undefined;
  }

  return {
    mode: result.target.mode,
    containerTargetId: snapshot.zone.id,
    normalizedPoint: {
      x: clamp((result.point.x - snapshot.rect.left) / snapshot.rect.width),
      y: clamp((result.point.y - snapshot.rect.top) / snapshot.rect.height),
    },
    requiredCapability: candidate.requiredCapability,
    layoutContextRevision: result.layoutContextRevision,
  };
}

function createDropTarget(
  zone: PreviewDropZone,
  mode: PreviewDropMode,
  compatible: boolean,
  reason?: string,
): PreviewDropTarget {
  return {
    zoneId: zone.id,
    selector: zone.selector,
    mode,
    compatible,
    ...(reason ? { reason } : {}),
  };
}

function containsPoint(rect: PreviewDropZoneRect, point: PreviewHitTestPoint) {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    point.x >= rect.left &&
    point.x <= rect.right &&
    point.y >= rect.top &&
    point.y <= rect.bottom
  );
}

function compareDropZoneSnapshots(left: PreviewDropZoneSnapshot, right: PreviewDropZoneSnapshot) {
  const areaDifference = area(left.rect) - area(right.rect);
  return areaDifference || left.zone.id.localeCompare(right.zone.id);
}

function area(rect: PreviewDropZoneRect) {
  return rect.width * rect.height;
}

function isFinitePoint(point: PreviewHitTestPoint) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}
