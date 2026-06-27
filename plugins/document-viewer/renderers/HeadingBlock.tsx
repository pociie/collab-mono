import type { DashboardDocumentBlockView } from '@collab/feature-workspace-model/rsc';

export function HeadingBlock({ block }: { block: DashboardDocumentBlockView }) {
  if (block.type === 'h1') {
    return (
      <h1 className="plugin-doc-viewer__h1">
        {block.icon && <span className="plugin-doc-viewer__block-icon">{block.icon}</span>}
        {block.text}
      </h1>
    );
  }
  return (
    <h2 className="plugin-doc-viewer__h2">
      {block.icon && <span className="plugin-doc-viewer__block-icon">{block.icon}</span>}
      {block.text}
    </h2>
  );
}
