import { SettingsRow } from './SettingsRow';

export function SettingsVariantProperty({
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
    <SettingsRow label={label} value={options.find(option => option.value === value)?.label}>
      <div className="settings-variant-property" role="radiogroup" aria-label={label}>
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
