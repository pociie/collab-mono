import type { ReactNode } from 'react';
import type { WorkspaceDashboardOverviewView } from '@collab/feature-workspace-model/rsc';

export function wrapWithDocumentShell(
  node: ReactNode,
  overview: WorkspaceDashboardOverviewView,
): ReactNode {
  const documentSource = (overview.activeDocument?.source ?? '').split(':')[0];

  return (
    <div
      className="plugin-doc-viewer__shell"
      data-source={documentSource}
      data-work-area-id={overview.activeDocument.workAreaId}
      data-due-date={overview.activeDocument.dueDate}
    >
      {documentSource && (
        <div className="plugin-doc-viewer__source-badge" data-source={documentSource}>
          {documentSource === 'obsidian' ? '◆ Obsidian' : '○ Notion'}
        </div>
      )}
      {node}
    </div>
  );
}
