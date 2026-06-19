import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import type { IconName } from '@/features/display/ui/Icon';

interface EngineeringSectionProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

export function EngineeringSection({
  title,
  description,
  actionLabel,
  onAction,
  children,
}: EngineeringSectionProps) {
  return (
    <section className="eng-list-section">
      <header className="eng-list-section__header">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {actionLabel && onAction && (
          <button type="button" className="eng-section-action" onClick={onAction}>
            <Icon name="plus" size={14} />
            {actionLabel}
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

interface EngineeringListRowProps {
  title: string;
  description: string;
  color?: string;
  icon?: IconName;
  meta?: ReactNode;
  active?: boolean;
  onToggleActive?: () => void;
  statusLabel?: string;
  statusTone?: 'positive' | 'muted';
  expanded?: boolean;
  onToggleExpanded?: () => void;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
  children?: ReactNode;
}

export function EngineeringListRow({
  title,
  description,
  color,
  icon,
  meta,
  active,
  onToggleActive,
  statusLabel,
  statusTone = 'muted',
  expanded,
  onToggleExpanded,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  children,
}: EngineeringListRowProps) {
  const style = color ? ({ '--eng-row-color': color } as CSSProperties) : undefined;

  return (
    <div
      className="eng-list-entry"
      data-expanded={expanded ? 'true' : 'false'}
      data-inactive={active === false ? 'true' : 'false'}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={event => {
        if (!draggable) return;
        event.preventDefault();
        onDragOver?.();
      }}
      onDrop={event => {
        if (!draggable) return;
        event.preventDefault();
        onDrop?.();
      }}
      style={style}
    >
      <div className="eng-list-row">
        {draggable && (
          <span className="eng-list-row__grip" aria-hidden="true">
            <Icon name="grip" size={15} />
          </span>
        )}

        <button
          type="button"
          className="eng-list-row__main"
          aria-expanded={children ? expanded : undefined}
          onClick={onToggleExpanded}
        >
          <span className="eng-list-row__marker">
            {icon ? <Icon name={icon} size={14} /> : null}
          </span>
          <span className="eng-list-row__copy">
            <strong>{title}</strong>
            <span>{description}</span>
          </span>
          {meta && <span className="eng-list-row__meta">{meta}</span>}
        </button>

        {onToggleActive && (
          <button
            type="button"
            className="eng-status-pill"
            data-active={active ? 'true' : 'false'}
            aria-pressed={active}
            onClick={onToggleActive}
          >
            {active ? '활성' : '비활성'}
          </button>
        )}
        {!onToggleActive && statusLabel && (
          <span className="eng-status-pill" data-tone={statusTone}>
            {statusLabel}
          </span>
        )}

        {children && (
          <button
            type="button"
            className="eng-row-action"
            aria-label={expanded ? `${title} 설정 닫기` : `${title} 설정 열기`}
            aria-expanded={expanded}
            onClick={onToggleExpanded}
          >
            <Icon name="chevron-down" size={15} />
          </button>
        )}
      </div>

      {expanded && children && (
        <div className="eng-list-entry__detail">{children}</div>
      )}
    </div>
  );
}

export function EngineeringEmpty({ children }: { children: ReactNode }) {
  return <div className="eng-list-empty">{children}</div>;
}
