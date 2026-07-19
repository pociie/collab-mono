type TokenOption = {
  label: string;
  value: string;
};

export function SettingsVariablesStylesStack({
  effect,
  effectOptions,
  layout,
  layoutOptions,
  onEffectChange,
  onLayoutChange,
  onSurfaceChange,
  onTypeChange,
  surface,
  surfaceOptions,
  type,
  typeOptions,
}: {
  effect: string;
  effectOptions: TokenOption[];
  layout: string;
  layoutOptions: TokenOption[];
  onEffectChange(next: string): void;
  onLayoutChange(next: string): void;
  onSurfaceChange(next: string): void;
  onTypeChange(next: string): void;
  surface: string;
  surfaceOptions: TokenOption[];
  type: string;
  typeOptions: TokenOption[];
}) {
  return (
    <div className="settings-variables-stack" aria-label="Variables and styles">
      <header>
        <span>Variables & styles</span>
        <strong>{selectedLabel(surfaceOptions, surface)}</strong>
      </header>
      <div className="settings-variables-grid">
        <TokenSelect
          label="Surface"
          tokenType="Color style"
          options={surfaceOptions}
          value={surface}
          onChange={onSurfaceChange}
        />
        <TokenSelect
          label="Type"
          tokenType="Text style"
          options={typeOptions}
          value={type}
          onChange={onTypeChange}
        />
        <TokenSelect
          label="Effect"
          tokenType="Effect style"
          options={effectOptions}
          value={effect}
          onChange={onEffectChange}
        />
        <TokenSelect
          label="Spacing"
          tokenType="Layout style"
          options={layoutOptions}
          value={layout}
          onChange={onLayoutChange}
        />
      </div>
    </div>
  );
}

function TokenSelect({
  label,
  onChange,
  options,
  tokenType,
  value,
}: {
  label: string;
  onChange(next: string): void;
  options: TokenOption[];
  tokenType: string;
  value: string;
}) {
  return (
    <label className="settings-variable-token settings-token-picker">
      <span>{label}</span>
      <em>{tokenType}</em>
      <select
        aria-label={`${label} token`}
        value={value}
        onChange={event => onChange(event.currentTarget.value)}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function selectedLabel(options: TokenOption[], value: string) {
  return options.find(option => option.value === value)?.label ?? value;
}
