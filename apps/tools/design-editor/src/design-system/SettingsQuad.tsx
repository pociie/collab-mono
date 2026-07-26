import { SettingsRow } from './SettingsRow';

export type QuadValue = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit: 'px';
};

export function SettingsQuad({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  label: string;
  max?: number;
  min?: number;
  onChange(next: QuadValue): void;
  step?: number;
  value: QuadValue;
}) {
  const update = (key: keyof Omit<QuadValue, 'unit'>, nextValue: number) => {
    onChange({ ...value, [key]: nextValue });
  };

  return (
    <SettingsRow
      label={label}
      value={`${value.top}/${value.right}/${value.bottom}/${value.left}${value.unit}`}
    >
      <div className="settings-quad-control">
        <input
          aria-label={`${label} top`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.top}
          onChange={event => update('top', Number(event.currentTarget.value))}
        />
        <input
          aria-label={`${label} right`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.right}
          onChange={event => update('right', Number(event.currentTarget.value))}
        />
        <input
          aria-label={`${label} bottom`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.bottom}
          onChange={event => update('bottom', Number(event.currentTarget.value))}
        />
        <input
          aria-label={`${label} left`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.left}
          onChange={event => update('left', Number(event.currentTarget.value))}
        />
      </div>
    </SettingsRow>
  );
}
