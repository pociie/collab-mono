import type { ReactNode } from 'react';

export function SettingsPanel({
  children,
  eyebrow,
  title,
}: {
  children: ReactNode;
  eyebrow?: string;
  title: string;
}) {
  return (
    <section className="settings-panel">
      <header>
        {eyebrow ? <span>{eyebrow}</span> : null}
        <strong>{title}</strong>
      </header>
      {children}
    </section>
  );
}
