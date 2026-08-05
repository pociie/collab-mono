import type { PreviewHitTestPort } from '../../../application/ports/outbound/preview-hit-test-port.js';
import {
  hitTestPreviewDropZones,
  type PreviewDropZone,
  type PreviewDropZoneSnapshot,
} from '../../../domain/preview-placement/index.js';

export type DomDropZoneHitTestOptions = {
  dropZones: PreviewDropZone[];
  layoutContextRevision(): number;
  querySelector?(selector: string): Element | null;
};

export function createDomDropZoneHitTestPort(
  options: DomDropZoneHitTestOptions,
): PreviewHitTestPort {
  const dropZones = options.dropZones.map(cloneDropZone);
  const querySelector = options.querySelector ?? (selector => document.querySelector(selector));

  return {
    dropZones: () => dropZones.map(cloneDropZone),
    layoutContextRevision: options.layoutContextRevision,
    hitTest(input) {
      return hitTestPreviewDropZones({
        ...input,
        requestedLayoutContextRevision: input.layoutContextRevision,
        layoutContextRevision: options.layoutContextRevision(),
        snapshots: measureRegisteredDropZones(dropZones, querySelector),
      });
    },
  };
}

function measureRegisteredDropZones(
  dropZones: PreviewDropZone[],
  querySelector: (selector: string) => Element | null,
): PreviewDropZoneSnapshot[] {
  return dropZones.flatMap(zone => {
    const element = querySelector(zone.selector);
    if (!element) return [];
    const rect = element.getBoundingClientRect();
    return [
      {
        zone,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          right: rect.right,
          bottom: rect.bottom,
        },
      },
    ];
  });
}

function cloneDropZone(zone: PreviewDropZone): PreviewDropZone {
  return {
    ...zone,
    accepts: [...zone.accepts],
    modes: [...zone.modes],
  };
}
