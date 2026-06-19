import type { ReportPluginRegistry } from '@collab/plugin-report-viewer';
import { reportViewerPlugin } from '@collab/plugin-report-viewer';
import { designEditorPlugin } from '@collab/plugin-design-editor';

export const REPORT_PLUGIN_REGISTRY: ReportPluginRegistry = {
  get(id: string) {
    if (id === 'report-viewer') return reportViewerPlugin;
    if (id === 'design-editor') return designEditorPlugin;
    return undefined;
  },
};
