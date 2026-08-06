import { describe, expect, it } from 'vitest';
import { PREVIEW_HIT_TEST_COORDINATE_SPACE } from '../../../domain/preview-placement/index.js';
import { createDomDropZoneHitTestPort } from './dom-drop-zone-hit-test.js';

describe('DOM drop-zone hit-test adapter', () => {
  it('measures only selectors from the host-owned registry', () => {
    const queried: string[] = [];
    const port = createDomDropZoneHitTestPort({
      dropZones: [
        {
          id: 'graph-slot',
          selector: '[data-slot="graph"]',
          targetKind: 'slot',
          accepts: ['graph-recipe'],
          modes: ['replace'],
        },
      ],
      layoutContextRevision: () => 3,
      querySelector(selector) {
        queried.push(selector);
        return {
          getBoundingClientRect: () => ({
            top: 10,
            left: 20,
            width: 200,
            height: 100,
            right: 220,
            bottom: 110,
            x: 20,
            y: 10,
            toJSON: () => ({}),
          }),
        } as Element;
      },
    });

    const result = port.hitTest({
      point: {
        x: 100,
        y: 50,
        coordinateSpace: PREVIEW_HIT_TEST_COORDINATE_SPACE,
      },
      candidate: {
        kind: 'recipe',
        requiredCapability: 'graph-recipe',
      },
      mode: 'replace',
      layoutContextRevision: 3,
    });

    expect(queried).toEqual(['[data-slot="graph"]']);
    expect(result.target?.zoneId).toBe('graph-slot');
    expect(result.target?.compatible).toBe(true);
  });

  it('does not accept an arbitrary selector from the caller', () => {
    const port = createDomDropZoneHitTestPort({
      dropZones: [],
      layoutContextRevision: () => 1,
      querySelector: () => {
        throw new Error('No selector should be queried.');
      },
    });

    const result = port.hitTest({
      point: {
        x: 1,
        y: 1,
        coordinateSpace: PREVIEW_HIT_TEST_COORDINATE_SPACE,
      },
      candidate: {
        kind: 'executable-variant',
        requiredCapability: 'style-variant',
      },
      mode: 'inside',
    });

    expect(result.reason).toBe('no-registered-drop-zone-at-point');
  });
});
