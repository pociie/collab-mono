import type { PreviewDropMode, PreviewDropZone } from '@collab/app-design-preview/read-model';
import { RUNTIME_CORRELATION_RECIPE_CAPABILITY } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeRegistry';
import { PREVIEW_EDITABLE_TARGETS } from './editableComponentRegistry';

export const RUNTIME_OBSERVER_DROP_ZONE_PROJECTION_VERSION =
  'agent-runtime-observer/preview-drop-zones/v1' as const;

export const RUNTIME_OBSERVER_DROP_ZONE_APP_ID = 'agent-runtime-observer' as const;

export type RuntimeObserverDropTargetId = 'module-priority-table' | 'runtime-static-correlation';

export type RuntimeObserverDropZoneProjection = {
  schemaVersion: typeof RUNTIME_OBSERVER_DROP_ZONE_PROJECTION_VERSION;
  appId: typeof RUNTIME_OBSERVER_DROP_ZONE_APP_ID;
  mode: 'read-only';
  zones: PreviewDropZone[];
};

type DropZoneDeclaration = {
  id: string;
  nodeId: RuntimeObserverDropTargetId;
  targetKind: PreviewDropZone['targetKind'];
  accepts: string[];
  modes: PreviewDropMode[];
};

export const RUNTIME_OBSERVER_STYLE_VARIANT_CAPABILITY = 'style-variant' as const;

export function runtimeObserverStyleVariantCapability(nodeId: RuntimeObserverDropTargetId): string {
  return `${RUNTIME_OBSERVER_STYLE_VARIANT_CAPABILITY}:${nodeId}`;
}

const DROP_ZONE_DECLARATIONS: DropZoneDeclaration[] = [
  rootDropZone('module-priority-table'),
  rootDropZone('runtime-static-correlation'),
];

export const RUNTIME_OBSERVER_PREVIEW_DROP_ZONES: PreviewDropZone[] =
  projectDropZones(DROP_ZONE_DECLARATIONS);

export const RUNTIME_OBSERVER_DROP_ZONE_PROJECTION: RuntimeObserverDropZoneProjection = {
  schemaVersion: RUNTIME_OBSERVER_DROP_ZONE_PROJECTION_VERSION,
  appId: RUNTIME_OBSERVER_DROP_ZONE_APP_ID,
  mode: 'read-only',
  zones: RUNTIME_OBSERVER_PREVIEW_DROP_ZONES,
};

export function runtimeObserverDropZoneProjection(): RuntimeObserverDropZoneProjection {
  return {
    ...RUNTIME_OBSERVER_DROP_ZONE_PROJECTION,
    zones: RUNTIME_OBSERVER_PREVIEW_DROP_ZONES.map(zone => ({
      ...zone,
      accepts: [...zone.accepts],
      modes: [...zone.modes],
    })),
  };
}

function rootDropZone(nodeId: RuntimeObserverDropTargetId): DropZoneDeclaration {
  return {
    id: `${nodeId}:component`,
    nodeId,
    targetKind: 'component',
    accepts: [
      runtimeObserverStyleVariantCapability(nodeId),
      ...(nodeId === 'runtime-static-correlation' ? [RUNTIME_CORRELATION_RECIPE_CAPABILITY] : []),
    ],
    // In v1, replace means validated CSS-variable style retarget only. This
    // read model does not authorize DOM replacement or source writes.
    modes: ['replace'],
  };
}

function projectDropZones(declarations: DropZoneDeclaration[]): PreviewDropZone[] {
  const zonesById = new Map<string, PreviewDropZone>();

  for (const declaration of declarations) {
    const target = PREVIEW_EDITABLE_TARGETS.find(item => item.nodeId === declaration.nodeId);
    if (!target) {
      throw new Error(`Missing editable target for drop zone "${declaration.id}".`);
    }

    const selector = target.selector;

    const existing = zonesById.get(declaration.id);
    if (existing) {
      if (existing.selector !== selector || existing.targetKind !== declaration.targetKind) {
        throw new Error(`Conflicting drop zone declaration "${declaration.id}".`);
      }
      existing.accepts = unique([...existing.accepts, ...declaration.accepts]);
      existing.modes = unique([...existing.modes, ...declaration.modes]);
      continue;
    }

    zonesById.set(declaration.id, {
      id: declaration.id,
      selector,
      targetKind: declaration.targetKind,
      accepts: unique(declaration.accepts),
      modes: unique(declaration.modes),
    });
  }

  return [...zonesById.values()];
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
