import { SettingsRow } from './SettingsRow';

const OPTIONS = [
  ['left-top', 'LT'],
  ['center-top', 'CT'],
  ['right-top', 'RT'],
  ['left-center', 'LC'],
  ['center-center', 'CC'],
  ['right-center', 'RC'],
  ['left-bottom', 'LB'],
  ['center-bottom', 'CB'],
  ['right-bottom', 'RB'],
] as const;

export function SettingsAlignmentMatrix({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: string): void;
  value: string;
}) {
  return (
    <SettingsRow label={label}>
      <div className="settings-alignment-matrix" role="radiogroup">
        {OPTIONS.map(([optionValue, optionLabel]) => (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={optionValue === value}
            aria-label={`${label} ${optionLabel}`}
            onClick={() => onChange(optionValue)}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    </SettingsRow>
  );
}
