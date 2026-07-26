import { SettingsRow } from './SettingsRow';
import type { PairValue } from './SettingsPair';

export function SettingsStrokePattern({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  label: string;
  max?: number;
  min?: number;
  onChange(next: PairValue): void;
  step?: number;
  value: PairValue;
}) {
  const strokeStyle =
    value.first <= 0 ? 'Solid' : value.first <= value.second ? 'Dotted' : 'Dashed';

  return (
    <SettingsRow label={label} value={strokeStyle}>
      <div className="settings-stroke-pattern">
        <span
          aria-hidden="true"
          className="settings-stroke-preview"
          data-style={strokeStyle.toLowerCase()}
        />
        <label>
          <span>Dash</span>
          <input
            aria-label={`${label} dash`}
            max={max}
            min={min}
            onChange={event => onChange({ ...value, first: Number(event.currentTarget.value) })}
            step={step}
            type="number"
            value={value.first}
          />
        </label>
        <label>
          <span>Gap</span>
          <input
            aria-label={`${label} gap`}
            max={max}
            min={min}
            onChange={event => onChange({ ...value, second: Number(event.currentTarget.value) })}
            step={step}
            type="number"
            value={value.second}
          />
        </label>
      </div>
    </SettingsRow>
  );
}
