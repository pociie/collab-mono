import type { ShadowValue } from './SettingsShadow';

export function SettingsEffectStack({
  backgroundBlur,
  blendMode,
  blendModeOptions,
  label,
  onBackgroundBlurChange,
  onBlendModeChange,
  onOpacityChange,
  onShadowChange,
  opacity,
  shadow,
}: {
  backgroundBlur: number;
  blendMode: string;
  blendModeOptions: Array<{ label: string; value: string }>;
  label: string;
  onBackgroundBlurChange(next: number): void;
  onBlendModeChange(next: string): void;
  onOpacityChange(next: number): void;
  onShadowChange(next: ShadowValue): void;
  opacity: number;
  shadow: ShadowValue;
}) {
  const updateShadow = (next: Partial<ShadowValue>) => onShadowChange({ ...shadow, ...next });

  return (
    <div className="settings-effect-stack" aria-label={label}>
      <header>
        <span>Layer effects</span>
        <strong>
          {shadow.blur}px blur · {opacity}%
        </strong>
      </header>
      <div className="settings-effect-card">
        <div className="settings-effect-title">
          <span>Drop shadow</span>
          <output>
            {shadow.x}, {shadow.y}, {shadow.blur}, {shadow.spread}
          </output>
        </div>
        <div className="settings-effect-shadow-grid">
          <label>
            <span>X</span>
            <input
              aria-label="Drop shadow X"
              type="number"
              value={shadow.x}
              onChange={event => updateShadow({ x: Number(event.currentTarget.value) })}
            />
          </label>
          <label>
            <span>Y</span>
            <input
              aria-label="Drop shadow Y"
              type="number"
              value={shadow.y}
              onChange={event => updateShadow({ y: Number(event.currentTarget.value) })}
            />
          </label>
          <label>
            <span>Blur</span>
            <input
              aria-label="Drop shadow blur"
              min={0}
              type="number"
              value={shadow.blur}
              onChange={event => updateShadow({ blur: Number(event.currentTarget.value) })}
            />
          </label>
          <label>
            <span>Spread</span>
            <input
              aria-label="Drop shadow spread"
              type="number"
              value={shadow.spread}
              onChange={event => updateShadow({ spread: Number(event.currentTarget.value) })}
            />
          </label>
          <label>
            <span>Color</span>
            <input
              aria-label="Drop shadow color"
              type="color"
              value={shadow.color}
              onChange={event => updateShadow({ color: event.currentTarget.value })}
            />
          </label>
          <label>
            <span>Alpha</span>
            <input
              aria-label="Drop shadow opacity"
              max={100}
              min={0}
              type="number"
              value={shadow.opacity}
              onChange={event => updateShadow({ opacity: Number(event.currentTarget.value) })}
            />
          </label>
        </div>
      </div>
      <div className="settings-effect-inline">
        <label>
          <span>Opacity</span>
          <div>
            <input
              aria-label="Layer opacity slider"
              max={100}
              min={24}
              type="range"
              value={opacity}
              onChange={event => onOpacityChange(Number(event.currentTarget.value))}
            />
            <input
              aria-label="Layer opacity"
              max={100}
              min={24}
              type="number"
              value={opacity}
              onChange={event => onOpacityChange(Number(event.currentTarget.value))}
            />
          </div>
        </label>
        <label>
          <span>Blend mode</span>
          <select
            aria-label="Blend mode"
            value={blendMode}
            onChange={event => onBlendModeChange(event.currentTarget.value)}
          >
            {blendModeOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Background blur</span>
          <div>
            <input
              aria-label="Background blur slider"
              max={24}
              min={0}
              type="range"
              value={backgroundBlur}
              onChange={event => onBackgroundBlurChange(Number(event.currentTarget.value))}
            />
            <input
              aria-label="Background blur"
              max={24}
              min={0}
              type="number"
              value={backgroundBlur}
              onChange={event => onBackgroundBlurChange(Number(event.currentTarget.value))}
            />
          </div>
        </label>
      </div>
    </div>
  );
}
