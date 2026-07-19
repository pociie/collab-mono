import type { ReportPluginRegistry } from '../../../../plugins/report-viewer';
import { reportViewerPlugin } from '../../../../plugins/report-viewer';
import { designEditorPlugin } from '../../../../plugins/design-editor';

export const REPORT_PLUGIN_REGISTRY: ReportPluginRegistry = {
  get(id: string) {
    if (id === 'report-viewer') return reportViewerPlugin;
    if (id === 'design-editor') return designEditorPlugin;
    return undefined;
  },
};
