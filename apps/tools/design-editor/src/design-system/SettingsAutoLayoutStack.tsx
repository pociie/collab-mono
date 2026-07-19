import type { QuadValue } from './SettingsQuad';

const ALIGNMENT_OPTIONS = [
  ['left-top', 'LT'],
  ['center-top', 'CT'],
  ['right-top', 'RT'],
  ['left-center', 'LC'],
  ['center-center', 'CC'],
  ['right-center', 'RC'],
  ['left-bottom', 'LB'],
  ['center-bottom', 'CB'],
  ['right-bottom', 'RB'],
] as const;

export function SettingsAutoLayoutStack({
  alignment,
  onAlignmentChange,
  onPaddingChange,
  onRowHeightChange,
  padding,
  rowHeight,
}: {
  alignment: string;
  onAlignmentChange(next: string): void;
  onPaddingChange(next: QuadValue): void;
  onRowHeightChange(next: number): void;
  padding: QuadValue;
  rowHeight: number;
}) {
  const updatePadding = (patch: Partial<QuadValue>) => onPaddingChange({ ...padding, ...patch });

  return (
    <div className="settings-auto-layout-stack" aria-label="Auto layout">
      <header>
        <span>Auto layout</span>
        <strong>{rowHeight}px rows</strong>
      </header>
      <label className="settings-auto-layout-row-height">
        <span>Row height</span>
        <input
          type="range"
          aria-label="Row height slider"
          min={22}
          max={40}
          step={1}
          value={rowHeight}
          onChange={event => onRowHeightChange(Number(event.currentTarget.value))}
        />
        <input
          type="number"
          aria-label="Row height"
          min={22}
          max={40}
          step={1}
          value={rowHeight}
          onChange={event => onRowHeightChange(Number(event.currentTarget.value))}
        />
      </label>
      <div className="settings-auto-layout-padding" aria-label="Cell padding">
        <span>Padding</span>
        <div>
          <NumberBox
            label="T"
            value={padding.top}
            onChange={next => updatePadding({ top: next })}
          />
          <NumberBox
            label="R"
            value={padding.right}
            onChange={next => updatePadding({ right: next })}
          />
          <NumberBox
            label="B"
            value={padding.bottom}
            onChange={next => updatePadding({ bottom: next })}
          />
          <NumberBox
            label="L"
            value={padding.left}
            onChange={next => updatePadding({ left: next })}
          />
        </div>
      </div>
      <div className="settings-auto-layout-alignment" role="radiogroup" aria-label="Alignment">
        {ALIGNMENT_OPTIONS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={value === alignment}
            aria-label={`Alignment ${label}`}
            onClick={() => onAlignmentChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumberBox({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: number): void;
  value: number;
}) {
  return (
    <label>
      <span>{label}</span>
      <input
        type="number"
        aria-label={`Padding ${label}`}
        value={value}
        onChange={event => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}
