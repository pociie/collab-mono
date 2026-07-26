import { DesignPreviewHost } from '@collab/app-design-preview/react';
import { PREVIEW_EDITABLE_TARGETS, resolvePreviewSelector } from './editableComponentRegistry';

const APP_ID = 'agent-runtime-observer';

export function RuntimeDesignBridge({ allowedOrigins }: { allowedOrigins: string[] }) {
  return (
    <DesignPreviewHost
      appId={APP_ID}
      allowedOrigins={allowedOrigins}
      targets={PREVIEW_EDITABLE_TARGETS}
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
