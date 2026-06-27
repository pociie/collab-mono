import type { DashboardDocumentBlockView } from '@collab/feature-workspace-model/rsc';

export function CalloutBlock({ block }: { block: DashboardDocumentBlockView }) {
  return (
    <div className="plugin-doc-viewer__callout" data-tone={block.tone ?? 'default'}>
      <span className="plugin-doc-viewer__callout-icon">{block.icon ?? '✦'}</span>
      <div className="plugin-doc-viewer__callout-body">
        <p>{block.text}</p>
      </div>
    </div>
  );
}
