/**
 * SettingsPanel — generic floating panel shell + UI primitives
 *
 * 도메인 지식 없음. 스타일은 shared/styles/settings-panel.css 참조.
 * 도메인 조합은 features/display/DisplayPanel/ 에서 담당.
 */

import { useRef, useCallback, useEffect, useState } from 'react';
import type { ReactNode, CSSProperties } from 'react';

// ─── SettingsPanel shell ──────────────────────────────────────────────────────

interface SettingsPanelProps {
  open:     boolean;
  onClose:  () => void;
  title?:   string;
  children: ReactNode;
}

const PAD = 16;

export const SettingsPanel = ({ open, onClose, title = 'Settings', children }: SettingsPanelProps) => {
  const dragRef   = useRef<HTMLDivElement>(null);
  const offsetRef = useRef({ x: PAD, y: PAD });

  const clampToViewport = useCallback(() => {
    const panel = dragRef.current;
    if (!panel) return;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    offsetRef.current = {
      x: Math.min(Math.max(PAD, offsetRef.current.x), Math.max(PAD, window.innerWidth  - w - PAD)),
      y: Math.min(Math.max(PAD, offsetRef.current.y), Math.max(PAD, window.innerHeight - h - PAD)),
    };
    panel.style.right  = offsetRef.current.x + 'px';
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
    const onKey = (e: KeyboardEvent) => { if (e.ctrlKey && e.shiftKey && e.key === 'S') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onDragStart = (e: React.MouseEvent) => {
    const panel = dragRef.current;
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const startRight  = window.innerWidth  - r.right;
    const startBottom = window.innerHeight - r.bottom;
    const move = (ev: MouseEvent) => {
      offsetRef.current = {
        x: startRight  - (ev.clientX - sx),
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

// ─── Generic UI primitives ────────────────────────────────────────────────────

export const SettingsSection = ({ label }: { label: string }) => (
  <div className="sp-section">{label}</div>
);

interface SettingsRowProps { label: string; value?: string | number; children: ReactNode; inline?: boolean; }
export const SettingsRow = ({ label, value, children, inline = false }: SettingsRowProps) => (
  <div className={inline ? 'sp-row sp-row--inline' : 'sp-row'}>
    <div className="sp-label">
      <span>{label}</span>
      {value != null && <span className="sp-value">{value}</span>}
    </div>
    {children}
  </div>
);

// ── SettingsSelect ────────────────────────────────────────────────────────────

interface SelectOption { value: string; label: string; }
interface SettingsSelectProps {
  label:    string;
  value:    string;
  options:  SelectOption[];
  onChange: (v: string) => void;
}
export const SettingsSelect = ({ label, value, options, onChange }: SettingsSelectProps) => (
  <SettingsRow label={label}>
    <select className="sp-field" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </SettingsRow>
);

// ── SettingsRadio (segmented control) ─────────────────────────────────────────

interface RadioOption { value: string; label: string; }
interface SettingsRadioProps {
  label:    string;
  value:    string;
  options:  (string | RadioOption)[];
  onChange: (v: string) => void;
}
export const SettingsRadio = ({ label, value, options, onChange }: SettingsRadioProps) => {
  const opts     = options.map(o => typeof o === 'string' ? { value: o, label: o } : o);
  const n        = opts.length;
  const idx      = Math.max(0, opts.findIndex(o => o.value === value));
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const valueRef = useRef(value);
  valueRef.current = value;

  const segAt = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const i = Math.floor(((clientX - r.left - 2) / (r.width - 4)) * n);
    return opts[Math.max(0, Math.min(n - 1, i))].value;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    const v0 = segAt(e.clientX);
    if (v0 !== valueRef.current) onChange(v0);
    const move = (ev: PointerEvent) => {
      if (!trackRef.current) return;
      const v = segAt(ev.clientX);
      if (v !== valueRef.current) onChange(v);
    };
    const up = () => {
      setDragging(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <SettingsRow label={label}>
      <div
        ref={trackRef}
        role="radiogroup"
        onPointerDown={onPointerDown}
        className={dragging ? 'sp-segment is-dragging' : 'sp-segment'}
      >
        <div
          className="sp-segment-thumb"
          style={{ left: `calc(2px + ${idx} * (100% - 4px) / ${n})`, width: `calc((100% - 4px) / ${n})` }}
        />
        {opts.map(o => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value}>
            {o.label}
          </button>
        ))}
      </div>
    </SettingsRow>
  );
};

// ── SettingsColor chips ───────────────────────────────────────────────────────

export const isLight = (hex: string): boolean => {
  const h = hex.replace('#', '').padEnd(6, '0');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r * 299 + g * 587 + b * 114 > 148000;
};

export const CheckMark = ({ light }: { light: boolean }) => (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round"
          stroke={light ? 'rgba(0,0,0,.78)' : '#fff'} />
  </svg>
);

interface SettingsColorProps {
  label:    string;
  value:    string;
  options:  string[];
  onChange: (v: string) => void;
}
export const SettingsColor = ({ label, value, options, onChange }: SettingsColorProps) => {
  const cur = value.toLowerCase();
  return (
    <SettingsRow label={label}>
      <div className="sp-chips" role="radiogroup">
        {options.map(hex => {
          const on = hex.toLowerCase() === cur;
          return (
            <button
              key={hex}
              type="button"
              className="sp-chip"
              role="radio"
              aria-checked={on}
              data-on={on ? '1' : '0'}
              title={hex}
              style={{ background: hex }}
              onClick={() => onChange(hex)}
            >
              {on && <CheckMark light={isLight(hex)} />}
            </button>
          );
        })}
      </div>
    </SettingsRow>
  );
};
