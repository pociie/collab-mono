import { SettingsRow } from './SettingsRow';

export function SettingsRadio({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange(next: string): void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <SettingsRow label={label}>
      <div className="settings-segment" role="radiogroup">
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </SettingsRow>
  );
}
