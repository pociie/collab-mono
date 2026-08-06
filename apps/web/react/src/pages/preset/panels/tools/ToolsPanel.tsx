import { useMemo } from 'react';
import { usePresetToolRuntime } from '../../runtime/PresetToolRuntimeProvider';
import { ToolCard } from './ToolCard';
import { presetTooling } from './presetTooling';

export function ToolsPanel() {
  const { version, installTool, openTool, disableTool, removeTool, saveToolSettings } =
    usePresetToolRuntime();
  const cards = useMemo(() => presetTooling.listPresetToolCards(), [version]);
  const bindings = useMemo(() => presetTooling.listToolBindings(), [version]);

  return (
    <div className="stm-plugin-browser">
      <div className="stm-plugin-results">
        <div className="stm-plugin-results__header">
          <div>
            <strong>도구 목록</strong>
            <span>{cards.length}개</span>
          </div>
          <small>필요한 도구를 설치하고 연동된 애플리케이션을 관리합니다</small>
        </div>

        <div className="stm-plugin-list">
          {cards.map(card => {
            const activeBinding =
              bindings.find(binding => binding.toolId === card.id && binding.enabled) ??
              bindings.find(binding => binding.toolId === card.id);
            const linkedSurfaceId =
              card.linkedApplications[0]?.surfaceId ?? activeBinding?.surfaceId;
            const settings = activeBinding
              ? presetTooling.readToolSettings({
                  toolId: card.id,
                  surfaceId: activeBinding.surfaceId,
                })
              : null;
            return (
              <ToolCard
                key={card.id}
                card={card}
                settings={settings}
                onInstall={() => installTool({ toolId: card.id })}
                onOpen={() => openTool({ toolId: card.id, surfaceId: linkedSurfaceId })}
                onDisable={() => disableTool({ toolId: card.id, surfaceId: linkedSurfaceId })}
                onRemove={() => removeTool({ toolId: card.id, surfaceId: linkedSurfaceId })}
                onSaveSettings={saveToolSettings}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
