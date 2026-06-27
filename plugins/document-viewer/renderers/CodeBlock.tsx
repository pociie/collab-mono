import type { DashboardDocumentBlockView } from '@collab/feature-workspace-model/rsc';

export function CodeBlock({ block }: { block: DashboardDocumentBlockView }) {
  return (
    <div className="plugin-doc-viewer__code-wrap">
      <pre className="plugin-doc-viewer__code">{block.text}</pre>
    </div>
  );
}
