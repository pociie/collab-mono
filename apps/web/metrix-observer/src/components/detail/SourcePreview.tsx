import type { ReactNode } from 'react';
import { Button } from '../primitives/Button';

export type SourcePreviewEntry = {
  name: string;
  path: string;
  type: 'file' | 'directory';
};

export type SourcePreviewState = {
  path: string;
  status: 'idle' | 'loading' | 'loaded' | 'error';
  kind?: 'file' | 'directory';
  size?: number;
  truncated?: boolean;
  content?: string;
  entries?: SourcePreviewEntry[];
  error?: string;
};

export function SourceButton({
  path,
  onOpen,
  children,
  className = '',
}: {
  path?: string;
  onOpen: (path: string) => void;
  children?: ReactNode;
  className?: string;
}) {
  if (!path) return null;
  return (
    <button type="button" className={`sourceLink ${className}`} onClick={() => onOpen(path)}>
      {children ?? path}
    </button>
  );
}

export function SourcePreviewPanel({
  preview,
  onClose,
  onOpen,
}: {
  preview: SourcePreviewState;
  onClose: () => void;
  onOpen: (path: string) => void;
}) {
  return (
    <aside className={`sourcePanel detailPane ${preview.status === 'idle' ? 'empty' : 'active'}`} aria-live="polite">
      <div className="sourcePanelHeader">
        <div>
          <p className="eyebrow">Detail Surface</p>
          <h2>{preview.path || 'Select a file'}</h2>
        </div>
        <Button variant="ghost" onClick={onClose}>Close</Button>
      </div>
      {preview.status === 'idle' ? (
        <p className="sourceEmpty">파일 경로나 문서명을 선택하면 workspace source를 여기에서 확인할 수 있습니다.</p>
      ) : null}
      {preview.status === 'loading' ? <p className="sourceEmpty">Loading source...</p> : null}
      {preview.status === 'error' ? <p className="errorBanner">{preview.error ?? 'Source preview failed.'}</p> : null}
      {preview.status === 'loaded' && preview.kind === 'directory' ? (
        <ul className="sourceEntryList">
          {(preview.entries ?? []).map(entry => (
            <li key={entry.path}>
              <SourceButton path={entry.path} onOpen={onOpen}>
                <span>{entry.type}</span>
                <strong>{entry.name}</strong>
              </SourceButton>
            </li>
          ))}
          {(preview.entries?.length ?? 0) === 0 ? <li>표시할 directory entry가 없습니다.</li> : null}
        </ul>
      ) : null}
      {preview.status === 'loaded' && preview.kind === 'file' ? (
        <>
          <div className="sourceMeta">
            <span>{preview.size?.toLocaleString('ko-KR') ?? 0} bytes</span>
            {preview.truncated ? <span>truncated preview</span> : null}
          </div>
          <pre className="sourceCode">{preview.content}</pre>
        </>
      ) : null}
    </aside>
  );
}
