import {
  HandoffContextPackageMaterializer,
  HandoffPackagePlanOpenInputAssembler,
  HandoffPackagePlanBuilder,
} from '../application/handoff-package-planning.js';
import {
  createBuildHandoffContextPackageUseCase,
} from '../application/use-cases/build-handoff-context-package-use-case.js';
import type {
  BuildHandoffContextPackageUseCase,
} from '../application/ports/inbound/build-handoff-context-package.js';

export function buildHandoffContextPackageUseCase(): BuildHandoffContextPackageUseCase {
  return createBuildHandoffContextPackageUseCase({
    planner: new HandoffPackagePlanBuilder(new HandoffPackagePlanOpenInputAssembler()),
    materializer: new HandoffContextPackageMaterializer(),
  });
}
