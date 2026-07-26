import type { PairValue } from './SettingsPair';

export function SettingsPositionSizeStack({
  layerOrder,
  layerOrderOptions,
  lockRatio,
  maxHeight,
  minWidth,
  onLayerOrderChange,
  onLockRatioChange,
  onMaxHeightChange,
  onMinWidthChange,
  onOffsetChange,
  onRotationChange,
  onSizeChange,
  offset,
  rotation,
  size,
}: {
  layerOrder: string;
  layerOrderOptions: Array<{ label: string; value: string }>;
  lockRatio: boolean;
  maxHeight: number;
  minWidth: number;
  onLayerOrderChange(next: string): void;
  onLockRatioChange(next: boolean): void;
  onMaxHeightChange(next: number): void;
  onMinWidthChange(next: number): void;
  onOffsetChange(next: PairValue): void;
  onRotationChange(next: number): void;
  onSizeChange(next: PairValue): void;
  offset: PairValue;
  rotation: number;
  size: PairValue;
}) {
  return (
    <div className="settings-position-stack" aria-label="Position and size">
      <header>
        <span>Position & size</span>
        <strong>
          {size.first} x {size.second}
        </strong>
      </header>
      <div className="settings-position-grid">
        <NumberBox
          label="X"
          value={offset.first}
          onChange={next => onOffsetChange({ ...offset, first: next })}
        />
        <NumberBox
          label="Y"
          value={offset.second}
          onChange={next => onOffsetChange({ ...offset, second: next })}
        />
        <NumberBox
          label="W"
          value={size.first}
          onChange={next => onSizeChange({ ...size, first: next })}
        />
        <NumberBox
          label="H"
          value={size.second}
          onChange={next => onSizeChange({ ...size, second: next })}
        />
      </div>
      <div className="settings-position-bounds">
        <NumberBox label="Min W" value={minWidth} onChange={onMinWidthChange} />
        <NumberBox label="Max H" value={maxHeight} onChange={onMaxHeightChange} />
        <NumberBox label="Rotate" suffix="deg" value={rotation} onChange={onRotationChange} />
        <button
          type="button"
          className="settings-position-lock"
          aria-pressed={lockRatio}
          onClick={() => onLockRatioChange(!lockRatio)}
        >
          Lock ratio
        </button>
      </div>
      <div className="settings-position-layer" role="radiogroup" aria-label="Layer order">
        {layerOrderOptions.map(option => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === layerOrder}
            onClick={() => onLayerOrderChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumberBox({
  label,
  onChange,
  suffix,
  value,
}: {
  label: string;
  onChange(next: number): void;
  suffix?: string;
  value: number;
}) {
  return (
    <label>
      <span>{label}</span>
      <input
        type="number"
        aria-label={suffix ? `${label} ${suffix}` : label}
        value={value}
        onChange={event => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}
