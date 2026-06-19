'use client';
import { useState } from 'react';
import type { CommentView } from '../types.js';

type FilterState = 'all' | 'open' | 'resolved';

const FILTER_LABEL: Record<FilterState, string> = {
  all:      '전체',
  open:     '미해결',
  resolved: '해결됨',
};

function CommentItem({ comment }: { comment: CommentView }) {
  return (
    <li className="plugin-report-viewer__comment" data-status={comment.status}>
      <div
        className="plugin-report-viewer__comment-avatar"
        style={{ background: comment.authorColor }}
        aria-label={comment.authorName}
      >
        {comment.authorInitials}
      </div>
      <div className="plugin-report-viewer__comment-body">
        <strong className="plugin-report-viewer__comment-author">{comment.authorName}</strong>
        {comment.quote && (
          <blockquote className="plugin-report-viewer__comment-quote">
            {comment.quote}
          </blockquote>
        )}
        <p className="plugin-report-viewer__comment-text">{comment.body}</p>
        <time className="plugin-report-viewer__comment-time">{comment.createdAt}</time>
      </div>
    </li>
  );
}

export function CommentSidebar({ comments }: { comments: CommentView[] }) {
  const [filter, setFilter] = useState<FilterState>('all');

  const visible = filter === 'all'
    ? comments
    : comments.filter(c => c.status === filter);

  return (
    <aside className="plugin-report-viewer__comment-sidebar">
      <header className="plugin-report-viewer__comment-sidebar-header">
        <span className="plugin-report-viewer__comment-sidebar-title">
          코멘트
          <span className="plugin-report-viewer__comment-count">{comments.length}</span>
        </span>
        <div className="plugin-report-viewer__comment-filter" role="group" aria-label="코멘트 필터">
          {(Object.keys(FILTER_LABEL) as FilterState[]).map(f => (
            <button
              key={f}
              type="button"
              className="plugin-report-viewer__filter-btn"
              data-active={filter === f ? 'true' : 'false'}
              onClick={() => setFilter(f)}
            >
              {FILTER_LABEL[f]}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <p className="plugin-report-viewer__comment-empty">코멘트가 없습니다.</p>
      ) : (
        <ul className="plugin-report-viewer__comment-list">
          {visible.map(comment => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </ul>
      )}
    </aside>
  );
}
