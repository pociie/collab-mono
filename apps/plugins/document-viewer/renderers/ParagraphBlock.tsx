import type { DashboardDocumentBlockView } from '@collab/app-board';

function InlineMissionAction({ block }: { block: DashboardDocumentBlockView }) {
  if (block.extracted) {
    return (
      <span className="plugin-doc-viewer__paragraph-action">
        <span className="plugin-doc-viewer__extracted-badge">✓ 추출 완료</span>
      </span>
    );
  }
  if (!block.candidate) return null;
  return (
    <span className="plugin-doc-viewer__paragraph-action">
      <button
        type="button"
        className="plugin-doc-viewer__inline-extract-btn"
        data-inline-extract-anchor-id={block.id}
        data-default-label="미션 추출하기"
        aria-label="이 문단에서 미션 추출"
      >
        미션 추출하기
      </button>
    </span>
  );
}

export function ParagraphBlock({ block }: { block: DashboardDocumentBlockView }) {
  if (block.type === 'bullet') {
    return (
      <div
        className="plugin-doc-viewer__paragraph-row plugin-doc-viewer__bullet"
        data-candidate={block.candidate ? 'true' : 'false'}
        data-extracted={block.extracted ? 'true' : 'false'}
      >
        <span className="plugin-doc-viewer__bullet-main">
          <span className="plugin-doc-viewer__bullet-mark">•</span>
          <p>{block.text}</p>
        </span>
        <InlineMissionAction block={block} />
      </div>
    );
  }
  return (
    <div
      className="plugin-doc-viewer__paragraph-row"
      data-candidate={block.candidate ? 'true' : 'false'}
      data-extracted={block.extracted ? 'true' : 'false'}
    >
      <p className="plugin-doc-viewer__paragraph">{block.text}</p>
      <InlineMissionAction block={block} />
    </div>
  );
}
