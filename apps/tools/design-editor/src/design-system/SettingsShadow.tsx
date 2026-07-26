import { SettingsRow } from './SettingsRow';

export type ShadowValue = {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
};

export function SettingsShadow({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: ShadowValue): void;
  value: ShadowValue;
}) {
  const update = (next: Partial<ShadowValue>) => onChange({ ...value, ...next });

  return (
    <SettingsRow label={label} value={`${value.x}, ${value.y}, ${value.blur}, ${value.spread}`}>
      <div className="settings-shadow-control">
        <input
          aria-label={`${label} x`}
          type="number"
          value={value.x}
          onChange={event => update({ x: Number(event.currentTarget.value) })}
        />
        <input
          aria-label={`${label} y`}
          type="number"
          value={value.y}
          onChange={event => update({ y: Number(event.currentTarget.value) })}
        />
        <input
          aria-label={`${label} blur`}
          type="number"
          min={0}
          value={value.blur}
          onChange={event => update({ blur: Number(event.currentTarget.value) })}
        />
        <input
          aria-label={`${label} spread`}
          type="number"
          value={value.spread}
          onChange={event => update({ spread: Number(event.currentTarget.value) })}
        />
        <input
          aria-label={`${label} color`}
          type="color"
          value={value.color}
          onChange={event => update({ color: event.currentTarget.value })}
        />
        <input
          aria-label={`${label} opacity`}
          type="number"
          min={0}
          max={100}
          value={value.opacity}
          onChange={event => update({ opacity: Number(event.currentTarget.value) })}
        />
      </div>
    </SettingsRow>
  );
}
