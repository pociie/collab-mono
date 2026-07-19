import { SettingsRow } from './SettingsRow';

export type GradientValue = {
  angle: number;
  stops: Array<{ color: string; position: number }>;
};

export function SettingsGradient({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange(next: GradientValue): void;
  value: GradientValue;
}) {
  const stops = normalizeStops(value.stops);
  const nextStops = (index: number, patch: Partial<{ color: string; position: number }>) => {
    const next = [...stops];
    next[index] = { ...next[index], ...patch };
    onChange({ ...value, stops: sortStops(next) });
  };
  const addStop = () => {
    if (stops.length >= 5) return;
    const previous = stops[stops.length - 2] ?? stops[0];
    const next = stops[stops.length - 1] ?? { color: '#000000', position: 100 };
    const position = Math.round((previous.position + next.position) / 2);
    onChange({ ...value, stops: sortStops([...stops, { color: next.color, position }]) });
  };
  const removeStop = (index: number) => {
    if (stops.length <= 2) return;
    onChange({ ...value, stops: stops.filter((_, stopIndex) => stopIndex !== index) });
  };

  return (
    <SettingsRow label={label} value={`${value.angle}deg`}>
      <div className="settings-gradient-control">
        <label className="settings-gradient-angle">
          <span>Angle</span>
          <input
            type="range"
            aria-label={`${label} angle`}
            min={0}
            max={360}
            step={5}
            value={value.angle}
            onChange={event => onChange({ ...value, angle: Number(event.currentTarget.value) })}
          />
          <input
            type="number"
            aria-label={`${label} angle value`}
            min={0}
            max={360}
            step={5}
            value={value.angle}
            onChange={event => onChange({ ...value, angle: Number(event.currentTarget.value) })}
          />
        </label>
        {stops.map((stop, index) => (
          <div key={`${stop.color}-${index}`} className="settings-gradient-stop">
            <label>
              <span>{stopLabel(index, stops.length)}</span>
              <input
                type="color"
                aria-label={`${label} ${stopLabel(index, stops.length)} color`}
                value={stop.color}
                onChange={event => nextStops(index, { color: event.currentTarget.value })}
              />
              <input
                type="number"
                aria-label={`${label} ${stopLabel(index, stops.length)} position`}
                min={0}
                max={100}
                step={1}
                value={stop.position}
                onChange={event =>
                  nextStops(index, { position: Number(event.currentTarget.value) })
                }
              />
            </label>
            {stops.length > 2 ? (
              <button
                type="button"
                aria-label={`Remove ${stopLabel(index, stops.length)} stop`}
                onClick={() => removeStop(index)}
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <button
          className="settings-gradient-add"
          type="button"
          disabled={stops.length >= 5}
          onClick={addStop}
        >
          Add stop
        </button>
      </div>
    </SettingsRow>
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

function stopLabel(index: number, total: number) {
  if (index === 0) return 'Start';
  if (index === total - 1) return 'End';
  return `Stop ${index + 1}`;
}
