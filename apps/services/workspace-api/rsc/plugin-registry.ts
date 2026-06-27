import type { DocumentViewerPluginRegistry } from '@collab/feature-workspace-model/rsc';
import { documentViewerPlugin } from '@collab/plugin-document-viewer';

export const WORKSPACE_PLUGIN_REGISTRY: DocumentViewerPluginRegistry = {
  get(id: string) {
    if (id === 'document-viewer') return documentViewerPlugin;
    return undefined;
  },
};
