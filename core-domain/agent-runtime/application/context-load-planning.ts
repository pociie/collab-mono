import type {
  ContextLoadPlanItem,
  CreateContextAssemblyPlanInput,
} from './chat-runtime-assembly.js';
import {
  ContextPackageLoadPlan,
  type ContextPackageEvidenceRef,
} from '../domain/context-package/index.js';
import {
  chatRuntimeRouteOf,
} from './chat-runtime-policy.js';

export interface RuntimeContextWorkspaceRootRequirement {
  requiresWorkspaceRoot(input: Pick<CreateContextAssemblyPlanInput, 'route'>): boolean;
}

export class ChatRuntimeRouteWorkspaceRootRequirement implements RuntimeContextWorkspaceRootRequirement {
  requiresWorkspaceRoot(input: Pick<CreateContextAssemblyPlanInput, 'route'>): boolean {
    return chatRuntimeRouteOf(input.route)
      .requirement()
      .requiresWorkspaceRoot();
  }
}

export type RuntimeContextLoadMaterial = Parameters<typeof ContextPackageLoadPlan.fromRuntimeMaterial>[0];

export interface RuntimeContextLoadPlanAssembly {
  assemble(input: {
    readonly material: RuntimeContextLoadMaterial;
  }): ContextLoadPlanItem[];
}

export class DefaultRuntimeContextLoadPlanAssembler implements RuntimeContextLoadPlanAssembly {
  assemble(input: {
    readonly material: RuntimeContextLoadMaterial;
  }): ContextLoadPlanItem[] {
    return RuntimeContextLoadPlanningMaterial.from(input.material).loads();
  }
}

export class RuntimeContextLoadPlanner {
  constructor(
    private readonly workspaceRootRequirement: RuntimeContextWorkspaceRootRequirement =
      new ChatRuntimeRouteWorkspaceRootRequirement(),
    private readonly loadMaterialAssembler: RuntimeContextLoadMaterialAssembly =
      new DefaultRuntimeContextLoadMaterialAssembler(),
    private readonly loadPlanAssembler: RuntimeContextLoadPlanAssembly =
      new DefaultRuntimeContextLoadPlanAssembler(),
  ) {}

  plan(input: CreateContextAssemblyPlanInput): ContextLoadPlanItem[] {
    return this.loadPlanAssembler.assemble({
      material: this.loadMaterialAssembler.assemble({
        input,
        requiresWorkspaceRoot: this.workspaceRootRequirement.requiresWorkspaceRoot(input),
      }),
    });
  }
}

export interface RuntimeContextLoadMaterialAssembly {
  assemble(input: {
    readonly input: CreateContextAssemblyPlanInput;
    readonly requiresWorkspaceRoot: boolean;
  }): RuntimeContextLoadMaterial;
}

export class DefaultRuntimeContextLoadMaterialAssembler implements RuntimeContextLoadMaterialAssembly {
  assemble(input: {
    readonly input: CreateContextAssemblyPlanInput;
    readonly requiresWorkspaceRoot: boolean;
  }): RuntimeContextLoadMaterial {
    const { input: request, requiresWorkspaceRoot } = input;
    return {
      workspacePath: request.workspacePath,
      requiresWorkspaceRoot,
      agent: request.agent,
      agentSource: request.agentSource,
      continuationState: request.continuationState,
      evidenceRefs: request.contextRefs?.filter(isContextPackageEvidenceRef),
    };
  }
}

function isContextPackageEvidenceRef(ref: { readonly kind: string }): ref is ContextPackageEvidenceRef {
  return [
    'chat_message',
    'workspace_file',
    'workspace_directory',
    'mission_doc',
    'git_diff',
    'orchestrator_run',
    'sub_agent_run',
  ].includes(ref.kind);
}

class RuntimeContextLoadPlanningMaterial {
  private constructor(
    private readonly material: RuntimeContextLoadMaterial,
  ) {}

  static from(
    material: RuntimeContextLoadMaterial,
  ): RuntimeContextLoadPlanningMaterial {
    return new RuntimeContextLoadPlanningMaterial(material);
  }

  loads(): ContextLoadPlanItem[] {
    return [...ContextPackageLoadPlan.fromRuntimeMaterial(this.material).loads()];
  }
}
