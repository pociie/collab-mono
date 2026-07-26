import type { ReactNode } from 'react';

export function SettingsRow({
  children,
  label,
  value,
}: {
  children: ReactNode;
  label: string;
  value?: string | number;
}) {
  return (
    <div className="settings-row">
      <div>
        <span>{label}</span>
        {value == null ? null : <output>{value}</output>}
      </div>
      {children}
    </div>
  );
}
