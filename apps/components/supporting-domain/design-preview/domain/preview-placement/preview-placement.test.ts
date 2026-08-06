import { describe, expect, it } from 'vitest';
import type { PreviewDropZoneSnapshot } from './preview-placement.js';
import {
  createPlacementIntent,
  hitTestPreviewDropZones,
  PREVIEW_HIT_TEST_COORDINATE_SPACE,
} from './preview-placement.js';

const snapshots: PreviewDropZoneSnapshot[] = [
  {
    zone: {
      id: 'dashboard',
      selector: '[data-component="dashboard"]',
      targetKind: 'container',
      accepts: ['style-variant'],
      modes: ['inside'],
    },
    rect: {
      top: 0,
      left: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
    },
  },
  {
    zone: {
      id: 'graph-slot',
      selector: '[data-slot="graph"]',
      targetKind: 'slot',
      accepts: ['graph-recipe'],
      modes: ['replace'],
    },
    rect: {
      top: 100,
      left: 200,
      width: 400,
      height: 300,
      right: 600,
      bottom: 400,
    },
  },
];

const point = {
  x: 300,
  y: 250,
  coordinateSpace: PREVIEW_HIT_TEST_COORDINATE_SPACE,
} as const;

describe('preview placement hit test', () => {
  it('selects the smallest compatible registered zone deterministically', () => {
    const result = hitTestPreviewDropZones({
      point,
      candidate: {
        kind: 'recipe',
        requiredCapability: 'graph-recipe',
      },
      mode: 'replace',
      layoutContextRevision: 7,
      snapshots,
    });

    expect(result.target).toEqual({
      zoneId: 'graph-slot',
      selector: '[data-slot="graph"]',
      mode: 'replace',
      compatible: true,
    });
    expect(result.layoutContextRevision).toBe(7);
  });

  it('can fall through an incompatible nested zone to a compatible parent', () => {
    const result = hitTestPreviewDropZones({
      point,
      candidate: {
        kind: 'executable-variant',
        requiredCapability: 'style-variant',
      },
      mode: 'inside',
      layoutContextRevision: 7,
      snapshots,
    });

    expect(result.target?.zoneId).toBe('dashboard');
    expect(result.target?.compatible).toBe(true);
  });

  it('returns a stable incompatibility reason without inventing a DOM target', () => {
    const result = hitTestPreviewDropZones({
      point,
      candidate: {
        kind: 'image-concept',
        requiredCapability: 'image-asset',
      },
      mode: 'replace',
      layoutContextRevision: 7,
      snapshots,
    });

    expect(result.target).toEqual(
      expect.objectContaining({
        zoneId: 'graph-slot',
        compatible: false,
        reason: 'drop-zone-does-not-accept-capability',
      }),
    );
  });

  it('rejects stale layout revisions before resolving a target', () => {
    const result = hitTestPreviewDropZones({
      point,
      candidate: {
        kind: 'recipe',
        requiredCapability: 'graph-recipe',
      },
      mode: 'replace',
      requestedLayoutContextRevision: 6,
      layoutContextRevision: 7,
      snapshots,
    });

    expect(result.target).toBeUndefined();
    expect(result.reason).toBe('layout-context-revision-mismatch');
  });

  it('creates a normalized serializable placement intent only for compatible results', () => {
    const candidate = {
      kind: 'recipe',
      requiredCapability: 'graph-recipe',
    } as const;
    const result = hitTestPreviewDropZones({
      point,
      candidate,
      mode: 'replace',
      layoutContextRevision: 7,
      snapshots,
    });

    const intent = createPlacementIntent(result, candidate, snapshots);

    expect(intent).toEqual({
      mode: 'replace',
      containerTargetId: 'graph-slot',
      normalizedPoint: { x: 0.25, y: 0.5 },
      requiredCapability: 'graph-recipe',
      layoutContextRevision: 7,
    });
    expect(JSON.parse(JSON.stringify(intent))).toEqual(intent);
  });
});
