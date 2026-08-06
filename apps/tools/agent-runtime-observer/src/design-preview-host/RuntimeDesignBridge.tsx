import { useMemo, useRef } from 'react';
import { DesignPreviewHost } from '@collab/app-design-preview/react';
import type { RuntimeCorrelationReadModel } from '../components/analysis/runtime-correlation/runtimeCorrelationReadModel';
import type { RuntimeCorrelationRecipePreviewStore } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipePreviewStore';
import { PREVIEW_EDITABLE_TARGETS, resolvePreviewSelector } from './editableComponentRegistry';
import {
  RUNTIME_OBSERVER_DROP_ZONE_APP_ID,
  RUNTIME_OBSERVER_PREVIEW_DROP_ZONES,
} from './previewDropZoneProjection';
import { createRuntimeCorrelationRecipeReportBinding } from './runtimeCorrelationRecipeReportBinding';

export function RuntimeDesignBridge({
  allowedOrigins,
  runtimeCorrelationReadModel,
  runtimeCorrelationRecipePreviewStore,
}: {
  allowedOrigins: string[];
  runtimeCorrelationReadModel: RuntimeCorrelationReadModel;
  runtimeCorrelationRecipePreviewStore: RuntimeCorrelationRecipePreviewStore;
}) {
  const runtimeCorrelationReadModelRef = useRef(runtimeCorrelationReadModel);
  runtimeCorrelationReadModelRef.current = runtimeCorrelationReadModel;
  const variantRenderer = useMemo(
    () =>
      createRuntimeCorrelationRecipeReportBinding(
        () => runtimeCorrelationReadModelRef.current,
        runtimeCorrelationRecipePreviewStore,
      ),
    [runtimeCorrelationRecipePreviewStore],
  );
  return (
    <DesignPreviewHost
      appId={RUNTIME_OBSERVER_DROP_ZONE_APP_ID}
      allowedOrigins={allowedOrigins}
      targets={PREVIEW_EDITABLE_TARGETS}
      dropZones={RUNTIME_OBSERVER_PREVIEW_DROP_ZONES}
      variantRenderer={variantRenderer}
      resolveSelector={resolveAgentRuntimePreviewSelector}
    />
  );
}

function resolveAgentRuntimePreviewSelector(
  nodeId?: string,
  selector?: string,
  propertyId?: string,
) {
  if (!nodeId) return selector;
  return resolvePreviewSelector(nodeId, selector, propertyId) ?? undefined;
}
