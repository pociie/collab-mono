import { SettingsRow } from './SettingsRow';

export function SettingsTokenPicker({
  label,
  onChange,
  options,
  tokenType,
  value,
}: {
  label: string;
  onChange(next: string): void;
  options: Array<{ label: string; value: string; resolvedValue?: unknown }>;
  tokenType: string;
  value: string;
}) {
  const selected = options.find(option => option.value === value);

  return (
    <SettingsRow label={label} value={selected?.label ?? value}>
      <div className="settings-token-picker">
        <span aria-hidden="true">{tokenTypeLabel(tokenType)}</span>
        <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </SettingsRow>
  );
}

function tokenTypeLabel(tokenType: string) {
  if (tokenType === 'color') return 'Color style';
  if (tokenType === 'text') return 'Text style';
  if (tokenType === 'effect') return 'Effect style';
  if (tokenType === 'layout') return 'Layout style';
  if (tokenType === 'number') return 'Number variable';
  if (tokenType === 'boolean') return 'Boolean variable';
  return 'Variable';
}
