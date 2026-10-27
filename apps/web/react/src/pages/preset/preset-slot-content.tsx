'use client';

import { useEffect, useRef } from 'react';

import { Icon } from '@/features/display/ui/Icon';
import { DesignPanel } from './panels/design/DesignPanel';
import { EngineeringPanel } from './panels/engineering/EngineeringPanel';
import { GeneralPanel } from './panels/general/GeneralPanel';
import { PluginsPanel } from './panels/plugins';
import { StoragePanel } from './panels/storage';
import { TeamPanel } from './panels/team';
import { ToolsPanel } from './panels/tools/ToolsPanel';
import type { PresetSlotProps } from './preset-slots';
import { CATEGORIES } from './preset-view-model';
import { usePresetStore } from './store/preset-store';
import {
  useCanManageStorage,
  useTeamSessionAuthority,
} from '@/application/authorization/use-session-authority';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';

function categoryIsAllowed(
  categoryId: (typeof CATEGORIES)[number]['id'],
  authority: ReturnType<typeof useTeamSessionAuthority>,
  canManageStorage: boolean,
): boolean {
  if (categoryId === 'team') return authority.canManageInvitations || authority.canManageMembers;
  if (categoryId === 'storage') return canManageStorage;
  return true;
}

export function PresetCategoryNavigation() {
  const { activeCategory, setActiveCategory } = usePresetStore();
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const canManageStorage = useCanManageStorage();
  const categories = CATEGORIES.filter(category =>
    categoryIsAllowed(category.id, authority, canManageStorage),
  );

  return (
    <nav className="stm-nav" aria-label="설정 카테고리">
      {categories.map(category => (
        <button
          key={category.id}
          type="button"
          className="stm-nav-item"
          aria-selected={activeCategory === category.id}
          onClick={() => setActiveCategory(category.id)}
        >
          <Icon name={category.icon} size={15} />
          {category.label}
        </button>
      ))}
    </nav>
  );
}

export function PresetCategoryWorkspace({ prefs, onPrefChange, titleId }: PresetSlotProps) {
  const activeCategory = usePresetStore(state => state.activeCategory);
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const canManageStorage = useCanManageStorage();
  const category = CATEGORIES.find(item => item.id === activeCategory) ?? CATEGORIES[0];
  const allowed = categoryIsAllowed(activeCategory, authority, canManageStorage);

  return (
    <div className="stm-content" data-category={activeCategory}>
      <div className="stm-content-header">
        <div className="stm-content-title" id={titleId}>
          {category.title}
        </div>
        <div className="stm-content-desc">{category.desc}</div>
      </div>

      <div className="stm-content-body" data-category={activeCategory}>
        {!allowed && <PresetForbiddenState categoryId={activeCategory} />}
        {allowed && activeCategory === 'general' && <GeneralPanel />}
        {allowed && activeCategory === 'design' && (
          <DesignPanel prefs={prefs} onPrefChange={onPrefChange} />
        )}
        {allowed && activeCategory === 'engineering' && <EngineeringPanel />}
        {allowed && activeCategory === 'team' && <TeamPanel />}
        {allowed && activeCategory === 'storage' && <StoragePanel />}
        {allowed && activeCategory === 'plugins' && <PluginsPanel />}
        {allowed && activeCategory === 'tools' && <ToolsPanel />}
      </div>
    </div>
  );
}

function PresetForbiddenState({ categoryId }: { readonly categoryId: string }) {
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section
      className="stm-status-bar"
      data-component="forbidden-state"
      data-resource={categoryId}
      data-state="forbidden"
    >
      <h3 ref={headingRef} tabIndex={-1} data-slot="heading">
        이 설정을 관리할 권한이 없습니다
      </h3>
      <p data-slot="description">
        현재 세션의 서버 권한이 변경되었습니다. 보호된 설정은 요청하지 않습니다.
      </p>
      <button
        type="button"
        className="stm-setup-btn"
        data-slot="return-action"
        onClick={() => setActiveCategory('general')}
      >
        일반 설정으로 돌아가기
      </button>
    </section>
  );
}
