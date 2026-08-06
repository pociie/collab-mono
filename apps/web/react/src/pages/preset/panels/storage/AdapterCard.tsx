import { Icon } from '@/features/display/ui/Icon';
import type { AdapterKind, AdapterConnectionState } from './types';
import { ADAPTER_META } from '@/pages/preset/panels/storage/adapter-meta';
import styles from './storage-panel.module.css';

interface AdapterCardProps {
  adapter: AdapterKind;
  state: AdapterConnectionState;
  isOpen: boolean;
  onSelect: () => void;
}

export function AdapterCard({ adapter, state, isOpen, onSelect }: AdapterCardProps) {
  const meta = ADAPTER_META[adapter];

  const stateLabel: Record<AdapterConnectionState, string> = {
    active: '활성',
    ready: '전환 가능',
    partial: '부분 설정',
    error: '확인 필요',
    unconfigured: '미설정',
  };

  return (
    <button
      type="button"
      className={styles.adapterCard}
      data-active={state === 'active' ? 'true' : 'false'}
      data-open={isOpen ? 'true' : 'false'}
      onClick={onSelect}
    >
      <div className={styles.adapterIcon}>
        <Icon name={meta.icon} size={18} />
      </div>

      <div className={styles.adapterMeta}>
        <div className={styles.adapterName}>{meta.label}</div>
        <div className={styles.adapterDescription}>{meta.desc}</div>
      </div>

      <span className={styles.adapterBadge} data-connection-state={state}>
        {stateLabel[state]}
      </span>

      <div className={styles.adapterChevron}>
        <Icon name="chevron-down" size={14} />
      </div>
    </button>
  );
}
