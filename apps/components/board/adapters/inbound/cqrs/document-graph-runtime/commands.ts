import type { WorkspacePreparedGraph } from '@collab/feature-workspace-model/composition';

export class SetPreparedGraphCommand {
  constructor(readonly graph: WorkspacePreparedGraph) {}
}

export class ClearPreparedGraphCommand {}
