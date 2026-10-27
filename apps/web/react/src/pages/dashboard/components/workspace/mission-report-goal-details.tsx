import { missionDescriptionToDetailSections } from './mission-detail.js';

export function MissionReportGoalDetails({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const detailSections = missionDescriptionToDetailSections(description);

  return (
    <dl
      aria-label={`${title} 상세`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        margin: 0,
        border: '1px solid var(--border)',
        borderRadius: 8,
        overflow: 'hidden',
        background: 'var(--bg)',
      }}
    >
      {detailSections.map((detail, index) => (
        <div
          key={`${detail.key}-${index}`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(92px, 116px) minmax(0, 1fr)',
            gap: 14,
            padding: '10px 12px',
            borderTop: index > 0 ? '1px solid var(--border)' : undefined,
            alignItems: 'start',
          }}
        >
          <dt
            style={{
              margin: 0,
              color: 'var(--fg-subtle)',
              fontSize: 10.5,
              fontWeight: 800,
              lineHeight: 1.6,
            }}
          >
            {detail.label}
          </dt>
          <dd
            style={{
              margin: 0,
              color: 'var(--fg-muted)',
              fontSize: 12.8,
              lineHeight: 1.72,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
          >
            {detail.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
