import { describe, expect, it } from 'vitest';
import {
  RUNTIME_OBSERVER_DROP_ZONE_PROJECTION,
  RUNTIME_OBSERVER_PREVIEW_DROP_ZONES,
  RUNTIME_OBSERVER_STYLE_VARIANT_CAPABILITY,
  runtimeObserverDropZoneProjection,
  runtimeObserverStyleVariantCapability,
} from './previewDropZoneProjection';

describe('runtime observer preview drop-zone projection', () => {
  it('publishes only the two explicitly supported style-variant roots', () => {
    const rootZones = RUNTIME_OBSERVER_PREVIEW_DROP_ZONES.filter(zone =>
      zone.id.endsWith(':component'),
    );

    expect(rootZones).toEqual([
      {
        id: 'module-priority-table:component',
        selector: "[data-component='module-priority-table']",
        targetKind: 'component',
        accepts: [runtimeObserverStyleVariantCapability('module-priority-table')],
        modes: ['replace'],
      },
      {
        id: 'runtime-static-correlation:component',
        selector: "[data-component='runtime-static-correlation']",
        targetKind: 'component',
        accepts: [
          runtimeObserverStyleVariantCapability('runtime-static-correlation'),
          'component-recipe:runtime-static-correlation',
        ],
        modes: ['replace'],
      },
    ]);
  });

  it('uses the canonical style capability and style-retarget mode', () => {
    expect(RUNTIME_OBSERVER_PREVIEW_DROP_ZONES[0]?.accepts).toEqual([
      `${RUNTIME_OBSERVER_STYLE_VARIANT_CAPABILITY}:module-priority-table`,
    ]);
    expect(RUNTIME_OBSERVER_PREVIEW_DROP_ZONES[1]?.accepts).toEqual([
      `${RUNTIME_OBSERVER_STYLE_VARIANT_CAPABILITY}:runtime-static-correlation`,
      'component-recipe:runtime-static-correlation',
    ]);
    expect(
      RUNTIME_OBSERVER_PREVIEW_DROP_ZONES.every(
        zone => zone.targetKind === 'component' && zone.modes[0] === 'replace',
      ),
    ).toBe(true);
  });

  it('exposes a deterministic read-only report without sharing mutable arrays', () => {
    expect(RUNTIME_OBSERVER_DROP_ZONE_PROJECTION).toMatchObject({
      schemaVersion: 'agent-runtime-observer/preview-drop-zones/v1',
      appId: 'agent-runtime-observer',
      mode: 'read-only',
    });

    const first = runtimeObserverDropZoneProjection();
    const second = runtimeObserverDropZoneProjection();
    first.zones[0]?.accepts.push('unsafe');
    first.zones[0]?.modes.push('inside');

    expect(second).toEqual(RUNTIME_OBSERVER_DROP_ZONE_PROJECTION);
    expect(second.zones[0]?.accepts).not.toContain('unsafe');
    expect(second.zones[0]?.modes).toEqual(['replace']);
  });
});
