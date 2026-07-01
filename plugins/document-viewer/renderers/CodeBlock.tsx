import type { DashboardDocumentBlockView } from '@collab/app-workspace-api';

export function CodeBlock({ block }: { block: DashboardDocumentBlockView }) {
  return (
    <div className="plugin-doc-viewer__code-wrap">
      <pre className="plugin-doc-viewer__code">{block.text}</pre>
    </div>
  );
}
