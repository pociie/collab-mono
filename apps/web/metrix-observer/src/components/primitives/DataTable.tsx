import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';

export function DataTable({
  children,
  compact = false,
  ariaLabel,
  className = '',
}: {
  children: ReactNode;
  compact?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={`tableWrap ${compact ? 'compactTableWrap' : ''} ${className}`.trim()}>
      <table className={`metricTable ${compact ? 'compactTable' : ''}`} aria-label={ariaLabel}>
        {children}
      </table>
    </div>
  );
}

export function EmptyTableRow({
  colSpan,
  title,
  children,
}: {
  colSpan: number;
  title: string;
  children?: ReactNode;
}) {
  return (
    <tr className="emptyTableRow">
      <td colSpan={colSpan}>
        <EmptyState title={title}>{children}</EmptyState>
      </td>
    </tr>
  );
}
