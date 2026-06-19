import type { ReviewerView } from '../types.js';

const STATUS_LABEL: Record<ReviewerView['status'], string> = {
  reading:    '읽는 중',
  commenting: '댓글 작성 중',
  waiting:    '대기',
  done:       '완료',
};

export function ReviewerStatusHeader({ reviewers }: { reviewers: ReviewerView[] }) {
  return (
    <header className="plugin-report-viewer__reviewer-header">
      <span className="plugin-report-viewer__reviewer-label">리뷰어</span>
      <ul className="plugin-report-viewer__reviewer-list">
        {reviewers.map(reviewer => (
          <li
            key={reviewer.id}
            className="plugin-report-viewer__reviewer"
            data-status={reviewer.status}
          >
            <div
              className="plugin-report-viewer__reviewer-avatar"
              style={{ background: reviewer.color }}
              aria-label={reviewer.name}
            >
              {reviewer.initials}
            </div>
            <span className="plugin-report-viewer__reviewer-name">{reviewer.name}</span>
            <span className="plugin-report-viewer__reviewer-status">
              {STATUS_LABEL[reviewer.status]}
            </span>
          </li>
        ))}
      </ul>
    </header>
  );
}
