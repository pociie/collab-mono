import { SettingsRow } from './SettingsRow';

export function SettingsSegmented({
  columns = 3,
  label,
  onChange,
  options,
  value,
}: {
  columns?: 2 | 3 | 4;
  label: string;
  onChange(next: string): void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <SettingsRow label={label}>
      <div className="settings-segment" data-columns={columns} role="radiogroup">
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
