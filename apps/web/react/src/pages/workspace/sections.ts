import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import { WORKSPACE_LAYOUTS } from '@/pages/workspace/layout-config';

function WorkspaceSectionBase(_: { slots: Slots }) {
  return null;
}

export const WorkspaceExecutionSection = withPanelLayout(
  'workspace-execution',
  WORKSPACE_LAYOUTS.execution,
  { storageKey: 'workspace:execution' },
)(WorkspaceSectionBase);
