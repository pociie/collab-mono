import { SettingsRow } from './SettingsRow';

export function SettingsNumber({
  label,
  max,
  min,
  onChange,
  step,
  unit,
  value,
}: {
  label: string;
  max?: number;
  min?: number;
  onChange(next: number): void;
  step?: number;
  unit?: string;
  value: number;
}) {
  return (
    <SettingsRow label={label} value={`${value}${unit ?? ''}`}>
      <div className="settings-number-control">
        <input
          type="range"
          aria-label={`${label} slider`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={event => onChange(Number(event.currentTarget.value))}
        />
        <input
          type="number"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={event => onChange(Number(event.currentTarget.value))}
        />
      </div>
    </SettingsRow>
  );
}
