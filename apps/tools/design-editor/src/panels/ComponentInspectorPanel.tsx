import { SettingsPanel } from '../design-system/SettingsPanel';
import type { VisibleControlGroup } from '../mcp/toolTypes';

export function ComponentInspectorPanel({ group }: { group: VisibleControlGroup | null }) {
  return (
    <SettingsPanel eyebrow="Selection" title={group?.label ?? 'No component selected'}>
      {group ? (
        <div className="inspector-grid">
          <div>
            <span>Node</span>
            <strong>{group.nodeId}</strong>
          </div>
          <div>
            <span>Controls</span>
            <strong>{group.controlCount}</strong>
          </div>
          <div>
            <span>Categories</span>
            <strong>{group.categories.join(', ')}</strong>
          </div>
        </div>
      ) : (
        <p className="empty-state">Select a component to inspect editable controls.</p>
      )}
    </SettingsPanel>
  );
}
