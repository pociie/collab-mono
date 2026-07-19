import type { PairValue } from './SettingsPair';

type StrokeOption = {
  label: string;
  value: string;
};

export function SettingsStrokeStack({
  cap,
  capOptions,
  color,
  dashGap,
  join,
  joinOptions,
  onCapChange,
  onColorChange,
  onDashGapChange,
  onJoinChange,
  onPositionChange,
  onSideChange,
  onStyleChange,
  onWeightChange,
  position,
  positionOptions,
  side,
  sideOptions,
  style,
  styleOptions,
  swatches,
  weight,
}: {
  cap: string;
  capOptions: StrokeOption[];
  color: string;
  dashGap: PairValue;
  join: string;
  joinOptions: StrokeOption[];
  onCapChange(next: string): void;
  onColorChange(next: string): void;
  onDashGapChange(next: PairValue): void;
  onJoinChange(next: string): void;
  onPositionChange(next: string): void;
  onSideChange(next: string): void;
  onStyleChange(next: string): void;
  onWeightChange(next: number): void;
  position: string;
  positionOptions: StrokeOption[];
  side: string;
  sideOptions: StrokeOption[];
  style: string;
  styleOptions: StrokeOption[];
  swatches: string[];
  weight: number;
}) {
  const strokePattern =
    dashGap.first <= 0 ? 'Solid' : dashGap.first <= dashGap.second ? 'Dotted' : 'Dashed';

  return (
    <div className="settings-stroke-stack" aria-label="Stroke layer">
      <header>
        <span>Stroke layer</span>
        <strong>
          {weight}px · {optionLabel(sideOptions, side)}
        </strong>
      </header>
      <div className="settings-stroke-swatch-row">
        <span
          aria-hidden="true"
          className="settings-stroke-preview"
          data-style={strokePattern.toLowerCase()}
        />
        <label>
          <span>Color</span>
          <input
            aria-label="Stroke color"
            type="color"
            value={color}
            onChange={event => onColorChange(event.currentTarget.value)}
          />
        </label>
        <label>
          <span>Weight</span>
          <input
            aria-label="Stroke weight"
            max={4}
            min={0}
            step={0.5}
            type="number"
            value={weight}
            onChange={event => onWeightChange(Number(event.currentTarget.value))}
          />
        </label>
      </div>
      {swatches.length > 0 ? (
        <div className="settings-stroke-swatches" aria-label="Stroke color swatches">
          {swatches.map(swatch => (
            <button
              key={swatch}
              aria-label={`Stroke color ${swatch}`}
              aria-pressed={swatch.toLowerCase() === color.toLowerCase()}
              style={{ background: swatch }}
              type="button"
              onClick={() => onColorChange(swatch)}
            />
          ))}
        </div>
      ) : null}
      <SegmentedControl
        ariaLabel="Stroke side"
        className="settings-stroke-side"
        options={sideOptions}
        value={side}
        visualSide
        onChange={onSideChange}
      />
      <div className="settings-stroke-grid">
        <label>
          <span>Style</span>
          <select
            aria-label="Stroke style"
            value={style}
            onChange={event => onStyleChange(event.currentTarget.value)}
          >
            {styleOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Dash</span>
          <input
            aria-label="Dash / gap dash"
            max={12}
            min={0}
            step={1}
            type="number"
            value={dashGap.first}
            onChange={event =>
              onDashGapChange({ ...dashGap, first: Number(event.currentTarget.value) })
            }
          />
        </label>
        <label>
          <span>Gap</span>
          <input
            aria-label="Dash / gap gap"
            max={12}
            min={0}
            step={1}
            type="number"
            value={dashGap.second}
            onChange={event =>
              onDashGapChange({ ...dashGap, second: Number(event.currentTarget.value) })
            }
          />
        </label>
      </div>
      <SegmentedControl
        ariaLabel="Stroke position"
        label="Position"
        options={positionOptions}
        value={position}
        onChange={onPositionChange}
      />
      <SegmentedControl
        ariaLabel="Join"
        label="Join"
        options={joinOptions}
        value={join}
        onChange={onJoinChange}
      />
      <SegmentedControl
        ariaLabel="Cap"
        label="Cap"
        options={capOptions}
        value={cap}
        onChange={onCapChange}
      />
    </div>
  );
}

function SegmentedControl({
  ariaLabel,
  className = 'settings-stroke-segment',
  label,
  onChange,
  options,
  value,
  visualSide = false,
}: {
  ariaLabel: string;
  className?: string;
  label?: string;
  onChange(next: string): void;
  options: StrokeOption[];
  value: string;
  visualSide?: boolean;
}) {
  return (
    <div className="settings-stroke-segment-group" aria-label={ariaLabel}>
      {label ? <span>{label}</span> : null}
      <div className={className} role="radiogroup">
        {options.map(option => (
          <button
            key={option.value}
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
            role="radio"
            type="button"
          >
            {visualSide ? <span aria-hidden="true" data-side={option.value} /> : null}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function optionLabel(options: StrokeOption[], value: string) {
  return options.find(option => option.value === value)?.label ?? value;
}
