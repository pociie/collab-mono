'use client';
import { useEffect, useRef } from 'react';
import type { DesignBlockView } from '../types.js';

// GrapesJS editor 인스턴스 최소 타입
interface GrapesjsEditorRef {
  destroy?: () => void;
}

export function DesignEditorBlock({ block }: { block: DesignBlockView }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let editor: GrapesjsEditorRef | undefined;

    import('@grapesjs/studio-sdk')
      .then(({ createEditor }) => {
        if (cancelled || !containerRef.current) return;
        editor = createEditor({
          container:      containerRef.current,
          project:        block.projectData ?? htmlToProject(block.html),
          storageManager: false,
          plugins:        [],
        });
      })
      .catch(() => {
        // SDK 미설치 시 정적 HTML 미리보기로 폴백
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = block.html;
        }
      });

    return () => {
      cancelled = true;
      editor?.destroy?.();
    };
    // block.designId가 바뀔 때만 에디터를 재마운트
  }, [block.designId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="plugin-design-editor__block"
      data-design-id={block.designId}
      data-state={block.state}
      data-linked-section={block.linkedSectionId}
    >
      <header className="plugin-design-editor__block-header">
        <span className="plugin-design-editor__block-label">{block.label}</span>
        <span
          className="plugin-design-editor__block-state"
          data-state={block.state}
        >
          {block.state}
        </span>
      </header>
      <div
        ref={containerRef}
        className="plugin-design-editor__grapesjs-container"
      />
    </div>
  );
}

function htmlToProject(html: string): Record<string, unknown> {
  return { pages: [{ name: 'Page', component: html }] };
}
