import type { WorkspaceDashboardOverviewView } from '@collab/app-board';
import type { PluginContext } from '@collab/app-board';

export async function candidateMarkerTransform(
  overview: WorkspaceDashboardOverviewView,
  _ctx: PluginContext,
): Promise<WorkspaceDashboardOverviewView> {
  const blocks = overview.activeDocument.blocks;
  if (!blocks) return overview;

  const candidates = blocks.filter(b => b.candidate && !b.extracted);
  const candidateCount = candidates.length;
  const candidateAnchorIds = candidates.map(b => b.id);

  return {
    ...overview,
    activeDocument: {
      ...overview.activeDocument,
      candidateCount,
      candidateAnchorIds,
    },
  };
}
