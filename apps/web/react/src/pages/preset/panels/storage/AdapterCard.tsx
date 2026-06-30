import { Icon } from '@/features/display/ui/Icon';
import type { AdapterKind, AdapterConnectionState } from './types';
import { ADAPTER_META } from '@/pages/preset/panels/storage/adapter-meta';

interface AdapterCardProps {
  adapter:  AdapterKind;
  state:    AdapterConnectionState;
  isOpen:   boolean;
  onSelect: () => void;
}

export function AdapterCard({
  adapter,
  state,
  isOpen,
  onSelect,
}: AdapterCardProps) {
  const meta = ADAPTER_META[adapter];

  const stateLabel: Record<AdapterConnectionState, string> = {
    active:       '활성',
    ready:        '전환 가능',
    partial:      '부분 설정',
    error:        '확인 필요',
    unconfigured: '미설정',
  };

  return (
    <button
      type="button"
      className="stm-adapter-card"
      data-active={state === 'active' ? 'true' : 'false'}
      data-open={isOpen ? 'true' : 'false'}
      onClick={onSelect}
    >
      <div className="stm-adapter-icon">
        <Icon name={meta.icon} size={18} />
      </div>

      <div className="stm-adapter-meta">
        <div className="stm-adapter-name">{meta.label}</div>
        <div className="stm-adapter-desc">{meta.desc}</div>
      </div>

      <span className="stm-adapter-badge" data-state={state}>
        {stateLabel[state]}
      </span>

      <div className="stm-adapter-chevron">
        <Icon name="chevron-down" size={14} />
      </div>
    </button>
  );
}
