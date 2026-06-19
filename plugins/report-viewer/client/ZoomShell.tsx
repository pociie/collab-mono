'use client';
import { useState, useCallback, type ReactNode } from 'react';

const REPORT_PAGE_WIDTH = 780;
const ZOOM_STEP         = 0.1;
const MIN_ZOOM          = 0.35;
const MAX_ZOOM          = 1.6;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

export function ZoomShell({ children }: { children: ReactNode }) {
  const [zoom, setZoom] = useState(1.0);

  const zoomIn  = useCallback(() => setZoom(z => clampZoom(z + ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom(z => clampZoom(z - ZOOM_STEP)), []);
  const reset   = useCallback(() => setZoom(1.0), []);

  return (
    <div className="plugin-report-viewer__zoom-host">
      <div className="plugin-report-viewer__zoom-controls" role="toolbar" aria-label="줌 컨트롤">
        <button type="button" className="plugin-report-viewer__zoom-btn" onClick={zoomOut} aria-label="축소">
          −
        </button>
        <button
          type="button"
          className="plugin-report-viewer__zoom-reset"
          onClick={reset}
          title="줌 초기화"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className="plugin-report-viewer__zoom-btn" onClick={zoomIn} aria-label="확대">
          +
        </button>
      </div>

      <div className="plugin-report-viewer__zoom-viewport">
        <div
          className="plugin-report-viewer__zoom-content"
          style={{
            width:           REPORT_PAGE_WIDTH,
            transform:       `scale(${zoom})`,
            transformOrigin: 'top center',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
