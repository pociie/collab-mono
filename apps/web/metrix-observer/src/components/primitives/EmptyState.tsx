import type { ReactNode } from 'react';

export function EmptyState({
  title,
  children,
  className = '',
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`emptyState ${className}`.trim()}>
      <strong>{title}</strong>
      {children ? <span>{children}</span> : null}
    </div>
  );
}
