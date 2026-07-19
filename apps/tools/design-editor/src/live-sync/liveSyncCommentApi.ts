import type { LiveSyncCommentDraft } from './liveSyncCommentDrafts';

interface LiveSyncCommentDraftResponse {
  ok?: boolean;
  summary?: string;
  data?: {
    draftCount?: number;
    drafts?: LiveSyncCommentDraft[];
  };
}

export async function loadLiveSyncCommentDrafts(): Promise<LiveSyncCommentDraft[]> {
  const response = await fetch('/api/live-sync-comments', { cache: 'no-store' });
  const payload = (await response.json()) as LiveSyncCommentDraftResponse;
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.summary || 'Failed to load live design comments.');
  }
  return payload.data?.drafts ?? [];
}
