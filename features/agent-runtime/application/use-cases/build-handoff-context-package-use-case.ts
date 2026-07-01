import type {
  BuildHandoffContextPackagePlanInput,
  BuildHandoffContextPackagePlanOutput,
  BuildHandoffContextPackageUseCase,
  MaterializeHandoffContextPackageInput,
} from '../ports/inbound/build-handoff-context-package.js';
import type {
  HandoffContextPackage,
} from '../chat-runtime-assembly.js';

export interface HandoffContextPackagePlanner {
  plan(input: BuildHandoffContextPackagePlanInput): BuildHandoffContextPackagePlanOutput;
}

export interface HandoffContextPackageMaterialization {
  materialize(input: MaterializeHandoffContextPackageInput): HandoffContextPackage | undefined;
}

export class HandoffContextPackageAssemblyRunner {
  constructor(private readonly dependencies: {
    readonly planner: HandoffContextPackagePlanner;
    readonly materializer: HandoffContextPackageMaterialization;
  }) {}

  plan(input: BuildHandoffContextPackagePlanInput): BuildHandoffContextPackagePlanOutput {
    return this.dependencies.planner.plan(input);
  }

  materialize(input: MaterializeHandoffContextPackageInput): HandoffContextPackage | undefined {
    return this.dependencies.materializer.materialize(input);
  }
}

export function createBuildHandoffContextPackageUseCase(deps: {
  readonly planner: HandoffContextPackagePlanner;
  readonly materializer: HandoffContextPackageMaterialization;
}): BuildHandoffContextPackageUseCase {
  const runner = new HandoffContextPackageAssemblyRunner(deps);

  return {
    plan(input: BuildHandoffContextPackagePlanInput): BuildHandoffContextPackagePlanOutput {
      return runner.plan(input);
    },

    materialize(input: MaterializeHandoffContextPackageInput): HandoffContextPackage | undefined {
      return runner.materialize(input);
    },
  };
}
