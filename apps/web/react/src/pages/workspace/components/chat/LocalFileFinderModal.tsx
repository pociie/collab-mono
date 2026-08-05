'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  formatBytes,
  formatModified,
  isLocalFsSupported,
  isPreviewableText,
  listDirectoryEntries,
  readTextPreview,
} from './local-fs';
import type { LocalFsEntry } from './local-fs';
import { connectWorkspaceRoot, resolveAbsolutePath, useLocalFsStore } from './local-fs-store';
import styles from '@/pages/workspace/workspace.module.css';

interface PathFrame {
  name: string;
  handle: FileSystemDirectoryHandle;
  relPath: string; // accumulated relative path up to (and including) this frame
}

interface LocalFileFinderModalProps {
  open: boolean;
  onClose: () => void;
  onAttach: (files: { relPath?: string; path?: string; name: string; content?: string }[]) => void;
}

interface ExternalAttachmentDraft {
  path: string;
  name: string;
  content?: string;
  size?: number;
  lastModified?: number;
}

function iconFor(entry: LocalFsEntry): string {
  if (entry.kind === 'directory') return '📁';
  const map: Record<string, string> = {
    ts: '🟦',
    tsx: '🟦',
    js: '🟨',
    jsx: '🟨',
    json: '🟫',
    md: '📄',
    mdx: '📄',
    yaml: '⚙️',
    yml: '⚙️',
    css: '🎨',
  };
  return map[entry.ext ?? ''] ?? '📄';
}

export function LocalFileFinderModal({ open, onClose, onAttach }: LocalFileFinderModalProps) {
  const rootHandle = useLocalFsStore(s => s.rootHandle);
  const rootLabel = useLocalFsStore(s => s.rootLabel);
  const rootPrefixPath = useLocalFsStore(s => s.rootPrefixPath);
  const favoriteDirs = useLocalFsStore(s => s.favoriteDirs);
  const setRootPrefixPath = useLocalFsStore(s => s.setRootPrefixPath);
  const toggleFavorite = useLocalFsStore(s => s.toggleFavorite);

  const [pathStack, setPathStack] = useState<PathFrame[]>([]);
  const [entries, setEntries] = useState<LocalFsEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [selected, setSelected] = useState<Map<string, LocalFsEntry>>(new Map());
  const [externalSelected, setExternalSelected] = useState<Map<string, ExternalAttachmentDraft>>(
    new Map(),
  );
  const [previewEntry, setPreviewEntry] = useState<LocalFsEntry | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [editingPrefix, setEditingPrefix] = useState(false);
  const [prefixDraft, setPrefixDraft] = useState(rootPrefixPath);

  const currentFrame = pathStack[pathStack.length - 1];

  async function loadDir(handle: FileSystemDirectoryHandle, relPrefix: string) {
    setLoading(true);
    try {
      setEntries(await listDirectoryEntries(handle, relPrefix));
    } finally {
      setLoading(false);
    }
  }

  // Initialize the breadcrumb once a root is available and the modal opens.
  useEffect(() => {
    if (!open || !rootHandle) return;
    if (pathStack.length === 0) {
      const root: PathFrame = { name: rootLabel, handle: rootHandle, relPath: '' };
      setPathStack([root]);
      void loadDir(rootHandle, '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rootHandle]);

  useEffect(() => {
    if (!open) {
      setSelected(new Map());
      setExternalSelected(new Map());
      setPreviewEntry(null);
      setPreviewText(null);
    }
  }, [open]);

  async function handleConnect() {
    setConnecting(true);
    const ok = await connectWorkspaceRoot();
    setConnecting(false);
    if (!ok) return;
    setPathStack([]); // re-triggers the init effect above with the new root
  }

  function goToBreadcrumb(index: number) {
    const frame = pathStack[index];
    if (!frame) return;
    setPathStack(pathStack.slice(0, index + 1));
    void loadDir(frame.handle, frame.relPath);
  }

  function openDirectory(entry: LocalFsEntry) {
    const frame: PathFrame = {
      name: entry.name,
      handle: entry.handle as FileSystemDirectoryHandle,
      relPath: entry.relPath,
    };
    setPathStack(prev => [...prev, frame]);
    void loadDir(frame.handle, frame.relPath);
  }

  async function selectFile(entry: LocalFsEntry) {
    setSelected(prev => {
      const next = new Map(prev);
      if (next.has(entry.relPath)) next.delete(entry.relPath);
      else next.set(entry.relPath, entry);
      return next;
    });
    setPreviewEntry(entry);
    if (isPreviewableText(entry.ext)) {
      setPreviewText(await readTextPreview(entry.handle as FileSystemFileHandle));
    } else {
      setPreviewText(null);
    }
  }

  async function pickExternalFiles() {
    if (!window.showOpenFilePicker) return;
    const handles = await window.showOpenFilePicker({ multiple: true });
    const next = new Map(externalSelected);
    for (const handle of handles) {
      const file = await handle.getFile();
      const key = `external:${file.name}:${file.lastModified}:${file.size}`;
      const isText = isPreviewableText(file.name.split('.').pop()?.toLowerCase());
      next.set(key, {
        path: `browser-file://${file.name}`,
        name: file.name,
        content: isText ? await file.text() : undefined,
        size: file.size,
        lastModified: file.lastModified,
      });
    }
    setExternalSelected(next);
  }

  const selectedList = useMemo(() => [...selected.values()], [selected]);
  const externalSelectedList = useMemo(() => [...externalSelected.values()], [externalSelected]);
  const totalSize =
    selectedList.reduce((sum, e) => sum + (e.size ?? 0), 0) +
    externalSelectedList.reduce((sum, e) => sum + (e.size ?? 0), 0);

  function savePrefix() {
    setRootPrefixPath(prefixDraft.trim());
    setEditingPrefix(false);
  }

  function confirmAttach() {
    onAttach([
      ...selectedList.map(e => ({ relPath: e.relPath, name: e.name })),
      ...externalSelectedList.map(e => ({ path: e.path, name: e.name, content: e.content })),
    ]);
    onClose();
  }

  if (!open) return null;

  return (
    <div className={styles.drawerBackdrop} onClick={onClose}>
      <aside
        className={styles.drawer}
        style={{
          width: 'clamp(560px, 56vw, 880px)',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.finderHeader}>
          <span className={styles.finderHeaderTitle}>로컬 파일 추가</span>
          <div style={{ flex: 1 }} />
          {window.showOpenFilePicker && (
            <button
              type="button"
              className={styles.finderPrefixEditBtn}
              onClick={() => void pickExternalFiles()}
            >
              외부 파일 선택
            </button>
          )}
          <button type="button" className={styles.finderCloseBtn} onClick={onClose}>
            ✕
          </button>
        </div>

        {!isLocalFsSupported() ? (
          <div className={styles.finderEmptyState}>
            이 브라우저는 로컬 폴더 접근(File System Access API)을 지원하지 않습니다.
            <br />
            Chrome 또는 Edge 최신 버전에서 이용해 주세요.
          </div>
        ) : !rootHandle ? (
          <div className={styles.finderEmptyState}>
            워크스페이스로 사용할 로컬 폴더를 연결하면 하위 디렉터리를 탐색할 수 있습니다.
            <button
              type="button"
              className={styles.finderConnectBtn}
              disabled={connecting}
              onClick={handleConnect}
            >
              {connecting ? '연결 중…' : '워크스페이스 폴더 연결'}
            </button>
          </div>
        ) : (
          <>
            {/* Breadcrumb */}
            <div className={styles.finderBreadcrumb}>
              {pathStack.map((frame, i) => (
                <span key={i} className={styles.finderBreadcrumbItem}>
                  {i > 0 && <span className={styles.finderBreadcrumbSep}>›</span>}
                  <button type="button" onClick={() => goToBreadcrumb(i)}>
                    {i === 0 ? `💻 ${frame.name}` : frame.name}
                  </button>
                </span>
              ))}
              <div style={{ flex: 1 }} />
              {currentFrame && (
                <button
                  type="button"
                  className={styles.finderFavBtn}
                  onClick={() =>
                    toggleFavorite({ name: currentFrame.name, relPath: currentFrame.relPath })
                  }
                  title="즐겨찾기 토글"
                >
                  {favoriteDirs.some(f => f.relPath === currentFrame.relPath) ? '★' : '☆'}
                </button>
              )}
            </div>

            {/* Root prefix configuration */}
            <div className={styles.finderPrefixRow}>
              {editingPrefix ? (
                <>
                  <input
                    className={styles.finderPrefixInput}
                    value={prefixDraft}
                    placeholder="/Users/me/projects/workspace-root"
                    onChange={e => setPrefixDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') savePrefix();
                    }}
                    autoFocus
                  />
                  <button type="button" className={styles.finderPrefixSaveBtn} onClick={savePrefix}>
                    저장
                  </button>
                </>
              ) : (
                <>
                  <span>
                    {rootPrefixPath
                      ? `전체 경로 접두사: ${rootPrefixPath}`
                      : '전체 경로 접두사가 설정되지 않았습니다 (브라우저는 OS 절대 경로를 알 수 없어요)'}
                  </span>
                  <button
                    type="button"
                    className={styles.finderPrefixEditBtn}
                    onClick={() => {
                      setPrefixDraft(rootPrefixPath);
                      setEditingPrefix(true);
                    }}
                  >
                    {rootPrefixPath ? '변경' : '입력'}
                  </button>
                </>
              )}
            </div>

            {/* Body: sidebar + table + preview */}
            <div className={styles.finderBody}>
              <div className={styles.finderSidebar}>
                <div className={styles.finderSidebarLabel}>즐겨찾기</div>
                {favoriteDirs.length === 0 && (
                  <div className={styles.finderSidebarEmpty}>
                    ☆ 아이콘으로 폴더를 즐겨찾기에 추가하세요
                  </div>
                )}
                <button
                  type="button"
                  className={styles.finderSidebarItem}
                  onClick={() => void pickExternalFiles()}
                >
                  📎 워크스페이스 밖 파일
                </button>
                {favoriteDirs.map(fav => (
                  <button
                    key={fav.relPath}
                    type="button"
                    className={styles.finderSidebarItem}
                    onClick={() =>
                      openDirectory({
                        name: fav.name,
                        relPath: fav.relPath,
                        kind: 'directory',
                        handle: rootHandle,
                      } as LocalFsEntry)
                    }
                  >
                    📁 {fav.name}
                  </button>
                ))}
              </div>

              <div className={styles.finderTableWrap}>
                <div className={styles.finderTableHeader}>
                  <span className={styles.finderColCheck} />
                  <span className={styles.finderColName}>이름</span>
                  <span className={styles.finderColMeta}>수정일</span>
                  <span className={styles.finderColMeta}>크기</span>
                </div>
                {loading ? (
                  <div className={styles.finderEmptyState}>불러오는 중…</div>
                ) : entries.length === 0 ? (
                  <div className={styles.finderEmptyState}>빈 폴더입니다</div>
                ) : (
                  entries.map(entry => (
                    <div
                      key={entry.relPath}
                      className={styles.finderRow}
                      data-selected={selected.has(entry.relPath) ? 'true' : 'false'}
                      onClick={() =>
                        entry.kind === 'directory' ? openDirectory(entry) : void selectFile(entry)
                      }
                    >
                      <span className={styles.finderColCheck}>
                        {entry.kind === 'file' && (
                          <input
                            type="checkbox"
                            checked={selected.has(entry.relPath)}
                            onChange={e => {
                              e.stopPropagation();
                              void selectFile(entry);
                            }}
                            onClick={e => e.stopPropagation()}
                          />
                        )}
                      </span>
                      <span className={styles.finderColName}>
                        {iconFor(entry)} {entry.name}
                      </span>
                      <span className={styles.finderColMeta}>
                        {formatModified(entry.lastModified)}
                      </span>
                      <span className={styles.finderColMeta}>
                        {entry.kind === 'file' ? formatBytes(entry.size) : '--'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {externalSelectedList.length > 0 && (
              <div className={styles.finderPreview}>
                <div className={styles.finderPreviewHeader}>
                  <strong>외부 파일</strong>
                  <span>브라우저에서 내용을 읽어 AI 컨텍스트로 첨부합니다.</span>
                </div>
                <div className={styles.finderExternalList}>
                  {externalSelectedList.map(file => (
                    <span key={file.path + file.name} className={styles.attachmentChip}>
                      📄 {file.name}
                      <button
                        type="button"
                        className={styles.attachmentChipRemove}
                        onClick={() => {
                          const next = new Map(externalSelected);
                          for (const [key, value] of next) {
                            if (value.name === file.name && value.size === file.size)
                              next.delete(key);
                          }
                          setExternalSelected(next);
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Preview */}
            {previewEntry && (
              <div className={styles.finderPreview}>
                <div className={styles.finderPreviewHeader}>
                  <strong>{previewEntry.name}</strong>
                  <span>{resolveAbsolutePath(previewEntry.relPath)}</span>
                </div>
                <div className={styles.finderPreviewMeta}>
                  <span>크기 {formatBytes(previewEntry.size)}</span>
                  <span>수정일 {formatModified(previewEntry.lastModified)}</span>
                </div>
                {previewText != null ? (
                  <pre className={styles.finderPreviewCode}>{previewText}</pre>
                ) : (
                  <div className={styles.finderPreviewUnsupported}>
                    미리보기를 지원하지 않는 파일 형식입니다.
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className={styles.finderFooter}>
          <span className={styles.finderFooterSummary}>
            선택한 파일 {selectedList.length + externalSelectedList.length}개 (
            {formatBytes(totalSize)})
          </span>
          <div style={{ flex: 1 }} />
          {(selectedList.length > 0 || externalSelectedList.length > 0) && (
            <button
              type="button"
              className={styles.finderClearBtn}
              onClick={() => {
                setSelected(new Map());
                setExternalSelected(new Map());
              }}
            >
              모두 해제
            </button>
          )}
          <button type="button" className={styles.finderCancelBtn} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={styles.finderAttachBtn}
            disabled={selectedList.length + externalSelectedList.length === 0}
            onClick={confirmAttach}
          >
            선택한 파일 첨부
          </button>
        </div>
      </aside>
    </div>
  );
}
