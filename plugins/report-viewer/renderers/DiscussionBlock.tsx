import type { DiscussionBlockView } from '../types.js';

export function DiscussionBlock({ block }: { block: DiscussionBlockView }) {
  return (
    <div className="plugin-report-viewer__discussion">
      <span className="plugin-report-viewer__discussion-role">{block.role}</span>
      <p className="plugin-report-viewer__discussion-content">{block.content}</p>
      <time className="plugin-report-viewer__discussion-time" dateTime={block.timestamp}>
        {block.timestamp}
      </time>
    </div>
  );
}
