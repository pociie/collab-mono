import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import type { ConnectionStatus } from '@/pages/preset/store/model-connection-store';

// ── Status badge ──────────────────────────────────────────────────────────────

function statusLabel(status: ConnectionStatus): string {
  if (status === 'connected') return '인증됨';
  if (status === 'detecting') return '인증 처리 중';
  return '미인증';
}

function statusTone(status: ConnectionStatus): 'positive' | 'warn' | 'muted' {
  if (status === 'connected') return 'positive';
  if (status === 'error')     return 'warn';
  return 'muted';
}

// ── Component ─────────────────────────────────────────────────────────────────

interface ModelProviderCardProps {
  id:             string;
  name:           string;
  desc:           string;
  color:          string;
  status:         ConnectionStatus;
  selectedModel?: string;
  expanded:       boolean;
  onToggle:       () => void;
  children:       ReactNode;
}

export function ModelProviderCard({
  id,
  name,
  desc,
  color,
  status,
  selectedModel,
  expanded,
  onToggle,
  children,
}: ModelProviderCardProps) {
  const tone  = statusTone(status);

  return (
    <div
      className="eng-list-entry eng-conn-card"
      data-expanded={expanded ? 'true' : 'false'}
      data-provider-id={id}
      style={{ '--eng-row-color': color } as CSSProperties}
    >
      <div className="eng-list-row">
        <button
          type="button"
          className="eng-list-row__main"
          aria-expanded={expanded}
          onClick={onToggle}
        >
          <span className="eng-list-row__marker eng-conn-dot" style={{ color }}>
            <Icon name="activity" size={14} />
          </span>
          <span className="eng-list-row__copy">
            <strong>{name}</strong>
            <span>{desc}</span>
          </span>
          {selectedModel && status === 'connected' && (
            <span className="eng-list-row__meta">{selectedModel}</span>
          )}
        </button>

        <span className="eng-status-pill" data-tone={tone}>
          {status === 'detecting'
            ? <span className="eng-conn-spinner" />
            : <span className="eng-conn-dot-mark" data-on={status === 'connected' ? 'true' : 'false'} />}
          {statusLabel(status)}
        </span>

        <button
          type="button"
          className="eng-row-action"
          aria-label={expanded ? `${name} 설정 닫기` : `${name} 설정 열기`}
          aria-expanded={expanded}
          onClick={onToggle}
        >
          <Icon name="chevron-down" size={15} />
        </button>
      </div>

      {expanded && (
        <div className="eng-list-entry__detail">{children}</div>
      )}
    </div>
  );
}
