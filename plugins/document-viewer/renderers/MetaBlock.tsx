import type { DashboardDocumentBlockView } from '@collab/feature-workspace-model/rsc';

// meta 블록: 작성자·협업자·최근 편집 시각 등 문서 헤더 메타데이터
// block.text 형식: "author:이름|collab:이름1,이름2|updated:시간"
function parseMeta(raw: string): { author?: string; collabs: string[]; updated?: string } {
  const parts = raw.split('|');
  const get = (key: string) => parts.find(p => p.startsWith(`${key}:`))?.slice(key.length + 1);
  const author  = get('author');
  const collabs = get('collab')?.split(',').filter(Boolean) ?? [];
  const updated = get('updated');
  return { author, collabs, updated };
}

export function MetaBlock({ block }: { block: DashboardDocumentBlockView }) {
  const { author, collabs, updated } = parseMeta(block.text);

  return (
    <div className="plugin-doc-viewer__meta">
      {author && (
        <span className="plugin-doc-viewer__meta-author">
          <span className="plugin-doc-viewer__meta-icon">✎</span>
          {author}
        </span>
      )}
      {collabs.length > 0 && (
        <span className="plugin-doc-viewer__meta-collabs">
          {collabs.map(c => (
            <span key={c} className="plugin-doc-viewer__meta-collab-avatar">
              {c.slice(0, 2).toUpperCase()}
            </span>
          ))}
        </span>
      )}
      {updated && (
        <time className="plugin-doc-viewer__meta-updated">{updated}</time>
      )}
    </div>
  );
}
