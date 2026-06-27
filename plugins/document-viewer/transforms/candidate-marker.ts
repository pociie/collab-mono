import type {
  WorkspaceDashboardOverviewView,
} from '@collab/feature-workspace-model/rsc';
import type { PluginContext } from '@collab/feature-workspace-model/rsc';

export async function candidateMarkerTransform(
  overview: WorkspaceDashboardOverviewView,
  _ctx: PluginContext,
): Promise<WorkspaceDashboardOverviewView> {
  const blocks = overview.activeDocument.blocks;
  if (!blocks) return overview;

  const candidates = blocks.filter(b => b.candidate);
  const candidateCount = candidates.length;
  const candidateAnchorIds = candidates.map(b => b.id);

  return {
    ...overview,
    activeDocument: {
      ...overview.activeDocument,
      candidateCount: candidateCount > 0 ? candidateCount : overview.activeDocument.candidateCount,
      candidateAnchorIds: candidateAnchorIds.length > 0 ? candidateAnchorIds : overview.activeDocument.candidateAnchorIds,
    },
  };
}
