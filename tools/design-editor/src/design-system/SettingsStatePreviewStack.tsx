type StateOption = {
  label: string;
  value: string;
};

export function SettingsStatePreviewStack({
  onChange,
  options,
  value,
}: {
  onChange(next: string): void;
  options: StateOption[];
  value: string;
}) {
  return (
    <div className="settings-state-stack" aria-label="State preview">
      <header>
        <span>State preview</span>
        <strong>{optionLabel(options, value)}</strong>
      </header>
      <div className="settings-state-options" role="radiogroup" aria-label="Preview state">
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            data-state-option={option.value}
            onClick={() => onChange(option.value)}
          >
            <span aria-hidden="true" />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function optionLabel(options: StateOption[], value: string) {
  return options.find(option => option.value === value)?.label ?? value;
}
