import { SettingsRow } from './SettingsRow';

export function SettingsToggle({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: boolean): void;
  value: boolean;
}) {
  return (
    <SettingsRow label={label} value={value ? 'On' : 'Off'}>
      <button
        type="button"
        className="settings-toggle"
        aria-pressed={value}
        onClick={() => onChange(!value)}
      >
        <span />
      </button>
    </SettingsRow>
  );
}
