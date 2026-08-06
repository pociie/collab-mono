import { useEffect, useMemo, useState, useRef } from 'react';
import type { ReactNode, CSSProperties } from 'react';

// ─── ResizableSplit ───────────────────────────────────────────────────────────
//
// N-panel split layout with drag-to-resize handles.
// Does NOT support reordering — use PanelLayout for drag-reorder.
//
// Sizes are stored as flex values (e.g. [1, 2, 1] = 25% / 50% / 25%).
// Handles convert pointer delta → flex delta via container dimension.

export interface ResizableSplitProps {
  direction?: 'horizontal' | 'vertical';
  children: ReactNode[];
  /** Minimum px per panel. Default 60px each. */
  minSizes?: number[];
  /** Initial flex values. Default: equal weight for each panel. */
  initialSizes?: number[];
  /** localStorage key for persistence. */
  storageKey?: string;
  style?: CSSProperties;
}

export const ResizableSplit = ({
  direction = 'horizontal',
  children,
  minSizes,
  initialSizes,
  storageKey,
  style,
}: ResizableSplitProps) => {
  const count = children.length;
  const isH = direction === 'horizontal';
  const defaultSizes = useMemo(() => initialSizes ?? Array(count).fill(1), [count, initialSizes]);

  const [sizes, setSizes] = useState<number[]>(defaultSizes);

  useEffect(() => {
    if (!storageKey) {
      setSizes(defaultSizes);
      return;
    }
    try {
      const saved = localStorage.getItem(`rsplit:${storageKey}`);
      setSizes(saved ? JSON.parse(saved) : defaultSizes);
    } catch {
      setSizes(defaultSizes);
    }
  }, [defaultSizes, storageKey]);

  const containerRef = useRef<HTMLDivElement>(null);

  const startDrag = (handleIdx: number, e: React.PointerEvent) => {
    e.preventDefault();
    const startPos = isH ? e.clientX : e.clientY;
    const snapSizes = [...sizes];
    const el = containerRef.current;
    if (!el) return;

    const containerDim = isH ? el.offsetWidth : el.offsetHeight;
    const total = snapSizes.reduce((a, b) => a + b, 0);
    const mins = minSizes ?? Array(count).fill(60);

    const move = (ev: PointerEvent) => {
      const pos = isH ? ev.clientX : ev.clientY;
      const dpx = pos - startPos;
      const dfl = (dpx / containerDim) * total;

      const minA = (mins[handleIdx] / containerDim) * total;
      const minB = (mins[handleIdx + 1] / containerDim) * total;

      const next = [...snapSizes];
      next[handleIdx] = Math.max(minA, snapSizes[handleIdx] + dfl);
      next[handleIdx + 1] = Math.max(minB, snapSizes[handleIdx + 1] - dfl);

      setSizes(next);
      if (storageKey) {
        try {
          localStorage.setItem(`rsplit:${storageKey}`, JSON.stringify(next));
        } catch (error) {
          void error;
        }
      }
    };

    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: isH ? 'row' : 'column',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        ...style,
      }}
    >
      {children.map((child, i) => (
        <>
          <div
            key={i}
            style={{
              flex: sizes[i],
              minWidth: 0,
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            {child}
          </div>

          {i < count - 1 && (
            <ResizeHandle key={`h-${i}`} isH={isH} onDragStart={e => startDrag(i, e)} />
          )}
        </>
      ))}
    </div>
  );
};

// ─── ResizeHandle ─────────────────────────────────────────────────────────────

type HandleState = 'idle' | 'hover' | 'active';

const ResizeHandle = ({
  isH,
  onDragStart,
}: {
  isH: boolean;
  onDragStart: (e: React.PointerEvent) => void;
}) => {
  const [state, setState] = useState<HandleState>('idle');

  return (
    <div
      onPointerDown={e => {
        setState('active');
        const up = () => {
          setState('idle');
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointerup', up);
        onDragStart(e);
      }}
      onPointerEnter={() => setState(s => (s === 'active' ? s : 'hover'))}
      onPointerLeave={() => setState(s => (s === 'active' ? s : 'idle'))}
      style={{
        flexShrink: 0,
        [isH ? 'width' : 'height']: state === 'active' ? 8 : 5,
        [isH ? 'height' : 'width']: '100%',
        cursor: isH ? 'col-resize' : 'row-resize',
        position: 'relative',
        zIndex: 10,
        background: state !== 'idle' ? 'var(--primary-soft)' : 'transparent',
        transition: 'background 120ms, width 150ms, height 150ms',
      }}
    >
      {/* active 드래그 중에는 center line 숨기고 tint만 표시 */}
      {state !== 'active' && (
        <div
          style={{
            position: 'absolute',
            ...(isH
              ? { top: 0, bottom: 0, left: '50%', width: 1, transform: 'translateX(-50%)' }
              : { left: 0, right: 0, top: '50%', height: 1, transform: 'translateY(-50%)' }),
            background: state === 'hover' ? 'var(--primary)' : 'var(--border)',
            transition: 'background 120ms, opacity 150ms',
          }}
        />
      )}
    </div>
  );
};

// ─── TestPanel ────────────────────────────────────────────────────────────────
//
// Colored placeholder panel for layout testing.
// Replace with real content when implementing features.

export const PANEL_COLORS = [
  'var(--primary)',
  'var(--agent-design)',
  'var(--info)',
  'var(--warn)',
  'var(--agent-report)',
  'var(--danger)',
] as const;

interface TestPanelProps {
  label: string;
  colorIdx?: number;
  children?: ReactNode;
  style?: CSSProperties;
}

export const TestPanel = ({ label, colorIdx = 0, children, style }: TestPanelProps) => {
  const c = PANEL_COLORS[colorIdx % PANEL_COLORS.length];
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: `color-mix(in srgb, ${c} 8%, transparent)`,
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          padding: '6px 14px',
          borderBottom: `1px solid color-mix(in srgb, ${c} 22%, transparent)`,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase' as const,
          color: c,
          flexShrink: 0,
          userSelect: 'none' as const,
        }}
      >
        {label}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          padding: '14px',
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};
