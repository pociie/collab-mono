export type MetricTone = 'neutral' | 'good' | 'warn';

function formatMetric(value: unknown): string {
  if (typeof value === 'number') return value.toLocaleString('ko-KR');
  if (typeof value === 'string') return value;
  return '0';
}

export function MetricTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: unknown;
  tone?: MetricTone;
}) {
  return (
    <section className={`statCard ${tone}`}>
      <span>{label}</span>
      <strong>{formatMetric(value)}</strong>
    </section>
  );
}
