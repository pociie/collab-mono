/**
 * SettingsPanel — generic floating panel shell + UI primitives
 *
 * 도메인 지식 없음. 스타일은 shared/styles/settings-panel.css 참조.
 * 도메인 조합은 features/display/DisplayPanel/ 에서 담당.
 */

import { useRef, useCallback, useEffect } from 'react';
import type { ReactNode, CSSProperties } from 'react';

// ─── SettingsPanel shell ──────────────────────────────────────────────────────

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

const PAD = 16;

export const SettingsPanel = ({
  open,
  onClose,
  title = 'Settings',
  children,
}: SettingsPanelProps) => {
  const dragRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef({ x: PAD, y: PAD });

  const clampToViewport = useCallback(() => {
    const panel = dragRef.current;
    if (!panel) return;
    const w = panel.offsetWidth,
      h = panel.offsetHeight;
    offsetRef.current = {
      x: Math.min(Math.max(PAD, offsetRef.current.x), Math.max(PAD, window.innerWidth - w - PAD)),
      y: Math.min(Math.max(PAD, offsetRef.current.y), Math.max(PAD, window.innerHeight - h - PAD)),
    };
    panel.style.right = offsetRef.current.x + 'px';
    panel.style.bottom = offsetRef.current.y + 'px';
  }, []);

  useEffect(() => {
    if (!open) return;
    clampToViewport();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(clampToViewport) : null;
    ro?.observe(document.documentElement);
    return () => ro?.disconnect();
  }, [open, clampToViewport]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onDragStart = (e: React.MouseEvent) => {
    const panel = dragRef.current;
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    const sx = e.clientX,
      sy = e.clientY;
    const startRight = window.innerWidth - r.right;
    const startBottom = window.innerHeight - r.bottom;
    const move = (ev: MouseEvent) => {
      offsetRef.current = {
        x: startRight - (ev.clientX - sx),
        y: startBottom - (ev.clientY - sy),
      };
      clampToViewport();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  if (!open) return null;

  return (
    <div
      ref={dragRef}
      className="sp-panel"
      style={{ right: offsetRef.current.x, bottom: offsetRef.current.y } as CSSProperties}
    >
      <div className="sp-header" onMouseDown={onDragStart}>
        <b>{title}</b>
        <button
          className="sp-close"
          aria-label="Close settings"
          onMouseDown={e => e.stopPropagation()}
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <div className="sp-body">{children}</div>
    </div>
  );
};
