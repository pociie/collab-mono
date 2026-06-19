import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import { OUTPUT_LAYOUT } from '@/pages/output/layout-config';

function OutputPublicationBase(_: { slots: Slots }) { return null; }

export const OutputPublicationSection = withPanelLayout(
  'output-publication',
  OUTPUT_LAYOUT,
  { storageKey: 'output' },
)(OutputPublicationBase);
