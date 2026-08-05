import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { updatePluginSettingsWorkflow } from '@/application/workflows/update-plugin-settings';
import type { PluginDescriptor } from './types';
import { PLUGIN_CATALOG } from './types';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

type PluginFilter = 'all' | 'active' | 'viewer' | 'editor';

const FILTERS: readonly { id: PluginFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'active', label: '활성' },
  { id: 'viewer', label: '뷰어' },
  { id: 'editor', label: '에디터' },
];

interface PluginRowProps {
  plugin: PluginDescriptor;
  isActive: boolean;
  onToggle: () => void;
  canWrite: boolean;
}

function PluginRow({ plugin, isActive, onToggle, canWrite }: PluginRowProps) {
  const available = plugin.status === 'available';
  const { Logo } = plugin;

  return (
    <article
      className="stm-plugin-row"
      data-active={isActive ? 'true' : 'false'}
      data-disabled={!available ? 'true' : 'false'}
    >
      <div
        className="stm-plugin-row__logo"
        style={{ '--plugin-accent': plugin.accent } as CSSProperties}
      >
        <Logo />
      </div>

      <div className="stm-plugin-row__content">
        <div className="stm-plugin-row__heading">
          <strong>{plugin.label}</strong>
          <span>v{plugin.version}</span>
        </div>
        <p>{plugin.desc}</p>
        <div className="stm-plugin-row__meta">
          <span>제작 {plugin.author}</span>
        </div>
      </div>

      <div className="stm-plugin-row__action">
        {available ? (
          <button
            type="button"
            className="stm-plugin-action"
            data-active={isActive ? 'true' : 'false'}
            aria-pressed={isActive}
            onClick={onToggle}
            disabled={!canWrite}
            title={canWrite ? undefined : '옵저버는 플러그인 설정을 변경할 수 없습니다.'}
          >
            {isActive && <Icon name="check" size={13} strokeWidth={2} />}
            {isActive ? '사용 중' : '사용'}
          </button>
        ) : (
          <span className="stm-plugin-action stm-plugin-action--soon">준비 중</span>
        )}
      </div>
    </article>
  );
}

export function PluginsPanel() {
  const slotPluginMap = useProjectWorkspaceStore(s => s.slotPluginMap);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const executor = useMutationExecutor();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PluginFilter>('all');

  function isActive(plugin: PluginDescriptor): boolean {
    return plugin.slots.some(slotId => slotPluginMap[slotId]?.includes(plugin.id));
  }

  const activeCount = PLUGIN_CATALOG.filter(p => isActive(p)).length;

  const visiblePlugins = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return PLUGIN_CATALOG.filter(plugin => {
      const matchesFilter =
        filter === 'all' || (filter === 'active' && isActive(plugin)) || plugin.category === filter;
      if (!matchesFilter) return false;
      if (!normalizedQuery) return true;

      return [
        plugin.label,
        plugin.desc,
        plugin.author,
        plugin.service,
        ...plugin.slots,
        ...plugin.keywords,
      ].some(value => value.toLowerCase().includes(normalizedQuery));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotPluginMap, filter, query]);

  function handleToggle(plugin: PluginDescriptor) {
    if (!authority.canWrite) return;
    const activate = !isActive(plugin);
    for (const slotId of plugin.slots) {
      void executor.run(updatePluginSettingsWorkflow, {
        userId: currentUserId,
        slotId,
        pluginId: plugin.id,
        activate,
      });
    }
  }

  return (
    <div className="stm-plugin-browser">
      <div className="stm-plugin-search">
        <Icon name="search" size={18} strokeWidth={1.8} />
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="플러그인, 기능 또는 슬롯 검색"
          aria-label="플러그인 검색"
        />
        {query && (
          <button type="button" aria-label="검색어 지우기" onClick={() => setQuery('')}>
            <Icon name="x" size={13} />
          </button>
        )}
      </div>

      <div className="stm-plugin-tabs" role="tablist" aria-label="플러그인 필터">
        {FILTERS.map(option => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={filter === option.id}
            onClick={() => setFilter(option.id)}
          >
            {option.label}
            {option.id === 'active' && <span>{activeCount}</span>}
          </button>
        ))}
      </div>

      <div className="stm-plugin-results">
        <div className="stm-plugin-results__header">
          <div>
            <strong>{filter === 'active' ? '활성 플러그인' : '플러그인 카탈로그'}</strong>
            <span>{visiblePlugins.length}개</span>
          </div>
          <small>현재 팀에 개별 적용됩니다</small>
        </div>

        {visiblePlugins.length > 0 ? (
          <div className="stm-plugin-list">
            {visiblePlugins.map(plugin => (
              <PluginRow
                key={plugin.id}
                plugin={plugin}
                isActive={isActive(plugin)}
                onToggle={() => handleToggle(plugin)}
                canWrite={authority.canWrite}
              />
            ))}
          </div>
        ) : (
          <div className="stm-plugin-empty">
            <Icon name="search" size={20} />
            <strong>일치하는 플러그인이 없습니다</strong>
            <span>검색어나 필터를 변경해 보세요.</span>
          </div>
        )}
      </div>
    </div>
  );
}
