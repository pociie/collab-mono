import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import { SHARE_LAYOUT } from '@/pages/share/layout-config';

function ShareReportReviewBase(_: { slots: Slots }) { return null; }

export const ShareReportReviewSection = withPanelLayout(
  'share-report-review',
  SHARE_LAYOUT,
  { storageKey: 'share' },
)(ShareReportReviewBase);
