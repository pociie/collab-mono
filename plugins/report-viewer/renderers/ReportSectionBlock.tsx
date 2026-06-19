import type { ReportSectionBlockView } from '../types.js';

const STATUS_LABEL: Record<ReportSectionBlockView['status'], string> = {
  open:      '진행 중',
  reviewing: '검토 중',
  resolved:  '완료',
};

export function ReportSectionBlock({ block }: { block: ReportSectionBlockView }) {
  return (
    <section
      id={block.anchor}
      className="plugin-report-viewer__section"
      data-status={block.status}
    >
      <header className="plugin-report-viewer__section-header">
        <h2 className="plugin-report-viewer__section-title">{block.title}</h2>
        <span
          className="plugin-report-viewer__section-status"
          data-status={block.status}
        >
          {STATUS_LABEL[block.status]}
        </span>
        {block.openCommentCount > 0 && (
          <span className="plugin-report-viewer__section-comment-count">
            {block.openCommentCount}개 미해결
          </span>
        )}
      </header>

      <p className="plugin-report-viewer__section-summary">{block.summary}</p>

      {block.decisions.length > 0 && (
        <ul className="plugin-report-viewer__decision-list">
          {block.decisions.map(d => (
            <li
              key={d.id}
              className="plugin-report-viewer__decision"
              data-status={d.status}
            >
              <span className="plugin-report-viewer__decision-status">{d.status}</span>
              <span className="plugin-report-viewer__decision-label">{d.label}</span>
              {d.rationale && (
                <span className="plugin-report-viewer__decision-rationale">{d.rationale}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
