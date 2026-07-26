import type { GradientValue } from './SettingsGradient';

export function SettingsFillStack({
  label,
  onGradientChange,
  onOpacityChange,
  onVisibleChange,
  opacity,
  value,
  visible,
}: {
  label: string;
  onGradientChange(next: GradientValue): void;
  onOpacityChange(next: number): void;
  onVisibleChange(next: boolean): void;
  opacity: number;
  value: GradientValue;
  visible: boolean;
}) {
  const stops = normalizeStops(value.stops);
  const updateStop = (index: number, patch: Partial<{ color: string; position: number }>) => {
    const next = [...stops];
    next[index] = { ...next[index], ...patch };
    onGradientChange({ ...value, stops: sortStops(next) });
  };
  const addStop = () => {
    if (stops.length >= 5) return;
    const before = stops[stops.length - 2] ?? stops[0];
    const after = stops[stops.length - 1] ?? { color: '#000000', position: 100 };
    const position = Math.round((before.position + after.position) / 2);
    onGradientChange({ ...value, stops: sortStops([...stops, { color: after.color, position }]) });
  };
  const removeStop = (index: number) => {
    if (stops.length <= 2) return;
    onGradientChange({ ...value, stops: stops.filter((_, stopIndex) => stopIndex !== index) });
  };

  return (
    <div className="settings-fill-stack" aria-label={label}>
      <header>
        <span>Fill layer</span>
        <strong>
          {visible ? 'Visible' : 'Hidden'} · {opacity}%
        </strong>
      </header>
      <div className="settings-fill-preview" style={{ background: gradientCss(value) }} />
      <div className="settings-fill-mode">
        <span>Linear gradient</span>
        <label>
          <span>Visible</span>
          <button type="button" aria-pressed={visible} onClick={() => onVisibleChange(!visible)}>
            {visible ? 'On' : 'Off'}
          </button>
        </label>
      </div>
      <label className="settings-fill-angle">
        <span>Angle</span>
        <input
          type="range"
          aria-label="Fill angle slider"
          min={0}
          max={360}
          step={5}
          value={value.angle}
          onChange={event =>
            onGradientChange({ ...value, angle: Number(event.currentTarget.value) })
          }
        />
        <input
          type="number"
          aria-label="Fill angle"
          min={0}
          max={360}
          step={5}
          value={value.angle}
          onChange={event =>
            onGradientChange({ ...value, angle: Number(event.currentTarget.value) })
          }
        />
      </label>
      <label className="settings-fill-opacity">
        <span>Opacity</span>
        <input
          aria-label="Fill opacity slider"
          max={100}
          min={0}
          type="range"
          value={opacity}
          onChange={event => onOpacityChange(Number(event.currentTarget.value))}
        />
        <input
          aria-label="Fill opacity"
          max={100}
          min={0}
          type="number"
          value={opacity}
          onChange={event => onOpacityChange(Number(event.currentTarget.value))}
        />
      </label>
      <div className="settings-fill-stops">
        {stops.map((stop, index) => (
          <div key={`${stop.color}-${index}`} className="settings-fill-stop">
            <label>
              <span>{stopLabel(index, stops.length)}</span>
              <input
                type="color"
                aria-label={`${stopLabel(index, stops.length)} fill color`}
                value={stop.color}
                onChange={event => updateStop(index, { color: event.currentTarget.value })}
              />
              <input
                type="number"
                aria-label={`${stopLabel(index, stops.length)} fill position`}
                min={0}
                max={100}
                step={1}
                value={stop.position}
                onChange={event =>
                  updateStop(index, { position: Number(event.currentTarget.value) })
                }
              />
            </label>
            {stops.length > 2 ? (
              <button
                type="button"
                aria-label={`Remove ${stopLabel(index, stops.length)} fill stop`}
                onClick={() => removeStop(index)}
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <button
        className="settings-fill-add"
        type="button"
        disabled={stops.length >= 5}
        onClick={addStop}
      >
        Add stop
      </button>
    </div>
  );
}

function normalizeStops(stops: GradientValue['stops']) {
  return sortStops(
    stops.length >= 2
      ? stops
      : [
          stops[0] ?? { color: '#ffffff', position: 0 },
          stops[1] ?? { color: '#000000', position: 100 },
        ],
  );
}

function sortStops(stops: GradientValue['stops']) {
  return [...stops]
    .map(stop => ({
      color: stop.color,
      position: Math.max(0, Math.min(100, Math.round(stop.position))),
    }))
    .sort((a, b) => a.position - b.position);
}

function gradientCss(value: GradientValue) {
  const stops = normalizeStops(value.stops)
    .map(stop => `${stop.color} ${stop.position}%`)
    .join(', ');
  return `linear-gradient(${value.angle}deg, ${stops})`;
}

function stopLabel(index: number, total: number) {
  if (index === 0) return 'Start';
  if (index === total - 1) return 'End';
  return `Stop ${index + 1}`;
}
