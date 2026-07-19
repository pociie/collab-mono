import { SettingsRow } from './SettingsRow';

export function SettingsSelect({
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
      <select value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </SettingsRow>
  );
}
