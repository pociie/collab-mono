import type { PresetLinkedApplicationEntry } from '@collab/app-tool-runtime';

export function LinkedApplications({
  applications,
}: {
  applications: PresetLinkedApplicationEntry[];
}) {
  if (applications.length === 0) return null;

  return (
    <section className="stm-tool-linked-apps" aria-label="연동된 애플리케이션">
      <strong>연동된 애플리케이션</strong>
      <div className="stm-tool-linked-apps__list">
        {applications.map(app => (
          <div
            key={app.surfaceId}
            className="stm-tool-linked-app"
            data-disabled={app.enabled ? 'false' : 'true'}
          >
            <span>{app.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
