import { SettingsRow } from './SettingsRow';

export function SettingsColor({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange(next: string): void;
  options: string[];
  value: string;
}) {
  return (
    <SettingsRow label={label} value={value}>
      <div className="settings-color-row" role="radiogroup">
        {options.map(option => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            style={{ backgroundColor: option }}
            onClick={() => onChange(option)}
          />
        ))}
      </div>
    </SettingsRow>
  );
}
