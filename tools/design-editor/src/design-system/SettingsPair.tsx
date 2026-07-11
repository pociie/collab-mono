import { SettingsRow } from './SettingsRow';
import type { NumericUnit } from '../settings-model/designPropertyTypes';

export type PairValue = {
  first: number;
  second: number;
  unit: NumericUnit;
  firstLabel: string;
  secondLabel: string;
};

export function SettingsPair({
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
  const formatted = `${value.first}${value.unit} / ${value.second}${value.unit}`;
  return (
    <SettingsRow label={label} value={formatted}>
      <div className="settings-pair-control">
        <label>
          <span>{value.firstLabel}</span>
          <input
            type="number"
            aria-label={`${label} ${value.firstLabel}`}
            min={min}
            max={max}
            step={step}
            value={value.first}
            onChange={event => onChange({ ...value, first: Number(event.currentTarget.value) })}
          />
        </label>
        <label>
          <span>{value.secondLabel}</span>
          <input
            type="number"
            aria-label={`${label} ${value.secondLabel}`}
            min={min}
            max={max}
            step={step}
            value={value.second}
            onChange={event => onChange({ ...value, second: Number(event.currentTarget.value) })}
          />
        </label>
      </div>
    </SettingsRow>
  );
}
