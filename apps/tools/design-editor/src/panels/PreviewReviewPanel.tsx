import { SettingsPanel } from '../design-system/SettingsPanel';
import type { PreviewData, VisibleControlGroup } from '../mcp/toolTypes';

export function PreviewReviewPanel({
  preview,
  selectedGroup,
  onCreatePreviewPatch,
  onReviewPreview,
}: {
  preview: PreviewData | null;
  selectedGroup: VisibleControlGroup | null;
  onCreatePreviewPatch(): Promise<void>;
  onReviewPreview(
    previewPatchId: string,
    status: 'accepted' | 'pending-review' | 'rejected',
  ): Promise<void>;
}) {
  const summary = preview?.preview.reviewSummary;
  return (
    <SettingsPanel eyebrow="Preview review" title="Review gate">
      <div className="metric-row">
        <strong>{summary?.previewCount ?? 0}</strong>
        <span>patches</span>
        <strong>{summary?.pendingCount ?? 0}</strong>
        <span>pending</span>
        <strong>{summary?.acceptedCount ?? 0}</strong>
        <span>accepted</span>
      </div>
      <button
        className="panel-action-button"
        type="button"
        disabled={!selectedGroup}
        onClick={() => void onCreatePreviewPatch()}
      >
        Create preview patch
      </button>
      <div className="queue-list">
        {preview?.preview.decisions.map(decision => (
          <article key={decision.previewPatchId}>
            <strong>{decision.previewPatchId}</strong>
            <span>
              {decision.reviewStatus} · {decision.nodeId} · {decision.operationCount} ops
            </span>
            <p>{decision.notes}</p>
            <div className="review-actions">
              <button
                type="button"
                onClick={() => void onReviewPreview(decision.previewPatchId, 'accepted')}
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => void onReviewPreview(decision.previewPatchId, 'pending-review')}
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => void onReviewPreview(decision.previewPatchId, 'rejected')}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
        {!preview?.preview.decisions.length ? (
          <p className="empty-state">No preview decisions loaded.</p>
        ) : null}
      </div>
    </SettingsPanel>
  );
}
