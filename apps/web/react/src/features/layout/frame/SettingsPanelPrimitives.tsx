import { useRef, useState } from 'react';
import type { ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import { isLight } from '@/features/layout/frame/settings-color-utils';

export const SettingsSection = ({ label }: { label: string }) => (
  <div className="sp-section">{label}</div>
);

interface SettingsRowProps {
  label: string;
  value?: string | number;
  children: ReactNode;
  inline?: boolean;
}
export const SettingsRow = ({ label, value, children, inline = false }: SettingsRowProps) => (
  <div className={inline ? 'sp-row sp-row--inline' : 'sp-row'}>
    <div className="sp-label">
      <span>{label}</span>
      {value != null && <span className="sp-value">{value}</span>}
    </div>
    {children}
  </div>
);

interface SelectOption {
  value: string;
  label: string;
}
interface SettingsSelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
}
export const SettingsSelect = ({ label, value, options, onChange }: SettingsSelectProps) => (
  <SettingsRow label={label}>
    <select className="sp-field" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </SettingsRow>
);

interface RadioOption {
  value: string;
  label: string;
}
interface SettingsRadioProps {
  label: string;
  value: string;
  options: (string | RadioOption)[];
  onChange: (v: string) => void;
}
export const SettingsRadio = ({ label, value, options, onChange }: SettingsRadioProps) => {
  const opts = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  const n = opts.length;
  const idx = Math.max(
    0,
    opts.findIndex(o => o.value === value),
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const valueRef = useRef(value);
  valueRef.current = value;

  const segAt = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const i = Math.floor(((clientX - r.left - 2) / (r.width - 4)) * n);
    return opts[Math.max(0, Math.min(n - 1, i))].value;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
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
          style={{
            left: `calc(2px + ${idx} * (100% - 4px) / ${n})`,
            width: `calc((100% - 4px) / ${n})`,
          }}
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

export const CheckMark = ({ light }: { light: boolean }) => (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path
      d="M3 7.2 5.8 10 11 4.2"
      fill="none"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke={light ? 'rgba(0,0,0,.78)' : '#fff'}
    />
  </svg>
);

interface SettingsColorProps {
  label: string;
  value: string;
  options: string[];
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
