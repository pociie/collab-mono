import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import {
  SUBAGENT_GRAPH_LAYOUT,
  SUBAGENT_ROOT_LAYOUT,
} from '@/pages/subagent/layout-config';

function SubagentSectionBase(_: { slots: Slots }) { return null; }

export const AgentScopeMonitorSection = withPanelLayout(
  'subagent-scope-monitor',
  SUBAGENT_ROOT_LAYOUT,
  { storageKey: 'subagent:root' },
)(SubagentSectionBase);

export const MissionHarnessInspectionSection = withPanelLayout(
  'subagent-mission-harness-inspection',
  SUBAGENT_GRAPH_LAYOUT,
  { storageKey: 'subagent:graph' },
)(SubagentSectionBase);
