import { SettingsRow } from './SettingsRow';
import type { QuadValue } from './SettingsQuad';

export function SettingsRadius({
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
  const allEqual =
    value.top === value.right && value.right === value.bottom && value.bottom === value.left;

  const update = (key: keyof Omit<QuadValue, 'unit'>, nextValue: number) => {
    onChange({ ...value, [key]: nextValue });
  };

  const updateAll = (nextValue: number) => {
    onChange({
      ...value,
      bottom: nextValue,
      left: nextValue,
      right: nextValue,
      top: nextValue,
    });
  };

  return (
    <SettingsRow label={label} value={allEqual ? `${value.top}${value.unit}` : 'Mixed'}>
      <div className="settings-radius-control">
        <label>
          <span>All</span>
          <input
            aria-label={`${label} all corners`}
            max={max}
            min={min}
            onChange={event => updateAll(Number(event.currentTarget.value))}
            step={step}
            type="number"
            value={allEqual ? value.top : ''}
          />
        </label>
        <div className="settings-radius-corners">
          <input
            aria-label={`${label} top left`}
            max={max}
            min={min}
            onChange={event => update('top', Number(event.currentTarget.value))}
            step={step}
            type="number"
            value={value.top}
          />
          <input
            aria-label={`${label} top right`}
            max={max}
            min={min}
            onChange={event => update('right', Number(event.currentTarget.value))}
            step={step}
            type="number"
            value={value.right}
          />
          <input
            aria-label={`${label} bottom right`}
            max={max}
            min={min}
            onChange={event => update('bottom', Number(event.currentTarget.value))}
            step={step}
            type="number"
            value={value.bottom}
          />
          <input
            aria-label={`${label} bottom left`}
            max={max}
            min={min}
            onChange={event => update('left', Number(event.currentTarget.value))}
            step={step}
            type="number"
            value={value.left}
          />
        </div>
      </div>
    </SettingsRow>
  );
}
