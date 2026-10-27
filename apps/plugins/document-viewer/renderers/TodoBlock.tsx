import type { DashboardDocumentBlockView } from '@collab/app-board';

export function TodoBlock({ block }: { block: DashboardDocumentBlockView }) {
  return (
    <div
      className="plugin-doc-viewer__todo"
      data-candidate={block.candidate ? 'true' : 'false'}
      data-extracted={block.extracted ? 'true' : 'false'}
    >
      <span
        className="plugin-doc-viewer__todo-check"
        data-checked={block.checked ? 'true' : 'false'}
      >
        {block.checked ? '✓' : ''}
      </span>
      <p>{block.text}</p>
      <span className="plugin-doc-viewer__todo-action">
        {block.extracted ? (
          <span className="plugin-doc-viewer__extracted-badge">✓ 추출됨</span>
        ) : block.candidate ? (
          <button
            type="button"
            className="plugin-doc-viewer__inline-extract-btn"
            data-inline-extract-anchor-id={block.id}
            data-default-label="미션 추출하기"
            aria-label="이 문단에서 미션 추출"
          >
            미션 추출하기
          </button>
        ) : null}
      </span>
    </div>
  );
}
