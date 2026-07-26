import { SettingsPanel } from '../design-system/SettingsPanel';
import { publicComponentLabel } from '../design-system/publicLabels';
import type { QueueData } from '../mcp/toolTypes';

function requestLabel(request: NonNullable<QueueData['queue']['requests']>[number]) {
  const text = request.requestText ?? request.text ?? request.id;
  return text.length > 96 ? `${text.slice(0, 93)}...` : text;
}

function provenanceLabel(notes?: string) {
  if (!notes) return 'manual request';
  if (notes.toLowerCase().includes('live-sync')) return 'live-sync evidence';
  if (notes.toLowerCase().includes('apps/tools/design-editor')) return 'editor request';
  return 'request note';
}

function provenanceSummary(notes: string) {
  return notes.length > 140 ? `${notes.slice(0, 137)}...` : notes;
}

export function BatchPlannerPanel({
  queue,
  onPlanBatch,
}: {
  queue: QueueData | null;
  onPlanBatch(): Promise<void>;
}) {
  const requests = queue?.queue.requests ?? [];

  return (
    <SettingsPanel eyebrow="Batch planner" title="Execution grouping">
      <button className="panel-action-button" type="button" onClick={() => void onPlanBatch()}>
        Plan batch through MCP
      </button>
      <div className="queue-evidence-list">
        <span>Request evidence</span>
        {requests.map(request => (
          <article key={request.id} className="queue-request-card">
            <div>
              <strong>{requestLabel(request)}</strong>
              <small>
                {request.status ?? 'queued'} · {provenanceLabel(request.notes)}
              </small>
            </div>
            {request.targetNodeIds?.length ? (
              <div className="target-chip-list" aria-label="Target components">
                {request.targetNodeIds.map(targetId => (
                  <span key={targetId}>{publicComponentLabel(targetId)}</span>
                ))}
              </div>
            ) : null}
            {request.notes ? <p>{provenanceSummary(request.notes)}</p> : null}
          </article>
        ))}
        {!requests.length ? (
          <p className="empty-state">No queued request evidence loaded.</p>
        ) : null}
      </div>
      <div className="queue-list">
        {queue?.queue.batches?.map(batch => (
          <article key={batch.id}>
            <strong>{batch.id}</strong>
            <span>
              {batch.mode ?? 'unknown'} · {batch.status ?? 'unknown'}
            </span>
            <p>{(batch.taskIds ?? []).length} linked tasks</p>
          </article>
        ))}
        {!queue?.queue.batches?.length ? (
          <p className="empty-state">No batch plan loaded.</p>
        ) : null}
      </div>
    </SettingsPanel>
  );
}
