import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import { HISTORY_LAYOUT } from '@/pages/history/layout-config';

function HistoryTraceExplorerBase(_: { slots: Slots }) {
  return null;
}

export const HistoryTraceExplorerSection = withPanelLayout(
  'history-trace-explorer',
  HISTORY_LAYOUT,
  { storageKey: 'history' },
)(HistoryTraceExplorerBase);
