import { SettingsRow } from './SettingsRow';

const sideOptions = [
  { label: 'Left', value: 'left' },
  { label: 'Row', value: 'row' },
  { label: 'All', value: 'all' },
];

export function SettingsStrokeSide({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: string): void;
  value: string;
}) {
  return (
    <SettingsRow
      label={label}
      value={sideOptions.find(option => option.value === value)?.label ?? value}
    >
      <div className="settings-stroke-side" role="radiogroup">
        {sideOptions.map(option => (
          <button
            key={option.value}
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
            role="radio"
            type="button"
          >
            <span aria-hidden="true" data-side={option.value} />
            {option.label}
          </button>
        ))}
      </div>
    </SettingsRow>
  );
}
