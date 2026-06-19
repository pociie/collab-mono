import type { AiCommentBlockView } from '../types.js';

export function AiCommentBlock({ block }: { block: AiCommentBlockView }) {
  return (
    <div className="plugin-report-viewer__ai-comment">
      <div className="plugin-report-viewer__ai-comment-label">AI 검토</div>
      <div className="plugin-report-viewer__ai-comment-body">
        <div className="plugin-report-viewer__ai-comment-section">
          <h4 className="plugin-report-viewer__ai-comment-heading">요약</h4>
          <p>{block.summary}</p>
        </div>
        <div className="plugin-report-viewer__ai-comment-section">
          <h4 className="plugin-report-viewer__ai-comment-heading">분석</h4>
          <p>{block.analysis}</p>
        </div>
        <div className="plugin-report-viewer__ai-comment-section">
          <h4 className="plugin-report-viewer__ai-comment-heading">권고</h4>
          <p>{block.recommendation}</p>
        </div>
      </div>
    </div>
  );
}
