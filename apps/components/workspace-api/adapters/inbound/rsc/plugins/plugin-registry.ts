import type { DocumentViewerPluginRegistry } from '@collab/app-workspace-api';
import { documentViewerPlugin } from '@collab/plugin-document-viewer';

export const WORKSPACE_PLUGIN_REGISTRY: DocumentViewerPluginRegistry = {
  get(id: string) {
    if (id === 'document-viewer') return documentViewerPlugin;
    return undefined;
  },
};
