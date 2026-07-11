'use client';

import { Icon } from '@/features/display/ui/Icon';
import { DesignPanel } from './panels/design/DesignPanel';
import { EngineeringPanel } from './panels/engineering/EngineeringPanel';
import { GeneralPanel } from './panels/general/GeneralPanel';
import { PluginsPanel } from './panels/plugins';
import { StoragePanel } from './panels/storage';
import { ToolsPanel } from './panels/tools/ToolsPanel';
import type { PresetSlotProps } from './preset-slots';
import { CATEGORIES } from './preset-view-model';
import { usePresetStore } from './store/preset-store';

export function PresetCategoryNavigation() {
  const { activeCategory, setActiveCategory } = usePresetStore();

  return (
    <nav className="stm-nav" aria-label="설정 카테고리">
      {CATEGORIES.map(category => (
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
  const category = CATEGORIES.find(item => item.id === activeCategory) ?? CATEGORIES[0];

  return (
    <div className="stm-content" data-category={activeCategory}>
      <div className="stm-content-header">
        <div className="stm-content-title" id={titleId}>
          {category.title}
        </div>
        <div className="stm-content-desc">{category.desc}</div>
      </div>

      <div className="stm-content-body" data-category={activeCategory}>
        {activeCategory === 'general' && <GeneralPanel />}
        {activeCategory === 'design' && <DesignPanel prefs={prefs} onPrefChange={onPrefChange} />}
        {activeCategory === 'engineering' && <EngineeringPanel />}
        {activeCategory === 'storage' && <StoragePanel />}
        {activeCategory === 'plugins' && <PluginsPanel />}
        {activeCategory === 'tools' && <ToolsPanel />}
      </div>
    </div>
  );
}
