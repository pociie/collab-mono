import {
  ContextAssemblyHandoffPackageMaterializer,
  ContextAssemblyPlanBuilder,
  createContextAssemblyPlan as buildContextAssemblyPlan,
  materializeHandoffContextPackage as materializeContextAssemblyHandoffPackage,
  type ContextAssemblyPlan,
  type CreateContextAssemblyPlanInput,
  type HandoffContextPackage,
} from '../application/chat-runtime-assembly.js';
import type {
  BuildHandoffContextPackageUseCase,
} from '../application/ports/inbound/build-handoff-context-package.js';
import {
  ChatRuntimeRouteWorkspaceRootRequirement,
  RuntimeContextLoadPlanner,
} from '../application/context-load-planning.js';
import {
  ChatRuntimeRouteCapabilityRequirementSource,
  RuntimeCapabilityLoadPlanner,
} from '../application/runtime-capability-load-planning.js';
import {
  McpDescriptorPinPolicy,
  ToolCapabilityProvisioning,
} from '../domain/tooling/index.js';
import {
  buildHandoffContextPackageUseCase,
} from './handoff-context-package.js';

export interface ContextAssemblyCollaborators {
  readonly assemblyPlanBuilder: ContextAssemblyPlanBuilder;
  readonly handoffPackageMaterializer: ContextAssemblyHandoffPackageMaterializer;
}

export function contextAssemblyCollaborators(input: {
  readonly handoffPackageUseCase?: BuildHandoffContextPackageUseCase;
} = {}): ContextAssemblyCollaborators {
  const handoffPackageUseCase = input.handoffPackageUseCase ?? buildHandoffContextPackageUseCase();
  return {
    assemblyPlanBuilder: new ContextAssemblyPlanBuilder(
      new RuntimeContextLoadPlanner(new ChatRuntimeRouteWorkspaceRootRequirement()),
      new RuntimeCapabilityLoadPlanner(
        new ToolCapabilityProvisioning(new McpDescriptorPinPolicy()),
        new ChatRuntimeRouteCapabilityRequirementSource(),
      ),
      handoffPackageUseCase,
    ),
    handoffPackageMaterializer: new ContextAssemblyHandoffPackageMaterializer(handoffPackageUseCase),
  };
}

export function createContextAssemblyPlan(input: CreateContextAssemblyPlanInput): ContextAssemblyPlan {
  return buildContextAssemblyPlan(input, contextAssemblyCollaborators().assemblyPlanBuilder);
}

export function materializeHandoffContextPackage(
  plan: ContextAssemblyPlan,
): HandoffContextPackage | undefined {
  return materializeContextAssemblyHandoffPackage(
    plan,
    contextAssemblyCollaborators().handoffPackageMaterializer,
  );
}
