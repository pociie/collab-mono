export type PreviewLayoutContextGeometry = {
  documentSize: {
    width: number;
    height: number;
  };
  zones: Array<{
    id: string;
    rect: {
      top: number;
      left: number;
      width: number;
      height: number;
    } | null;
  }>;
};

/**
 * Creates a deterministic geometry fingerprint for placement revision tracking.
 * Content-only DOM mutations do not invalidate a drag; registered zone or
 * document geometry changes do.
 */
export function createPreviewLayoutContextKey(input: PreviewLayoutContextGeometry): string {
  const documentKey = [
    finiteCoordinate(input.documentSize.width),
    finiteCoordinate(input.documentSize.height),
  ].join(':');
  const zoneKey = [...input.zones]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map(zone =>
      zone.rect
        ? [
            zone.id,
            finiteCoordinate(zone.rect.top),
            finiteCoordinate(zone.rect.left),
            finiteCoordinate(zone.rect.width),
            finiteCoordinate(zone.rect.height),
          ].join(':')
        : `${zone.id}:missing`,
    )
    .join('|');
  return `${documentKey}|${zoneKey}`;
}

function finiteCoordinate(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : 'invalid';
}
