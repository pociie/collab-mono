import type { ExecutionSurface } from './ports/outbound/agent-runtime-driver.js';
import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';
import {
  McpProjection,
  NativeToolProjection,
  RuntimeCapabilityProjectionStatus as RuntimeProjectedStatus,
  RuntimeCapabilityProjectionMaterial,
  RuntimeMcpProjectionInstruction,
  RuntimeNativeToolProjectionInstruction,
  SkillProjection,
  RuntimeSkillProjectionInstruction,
  RuntimeToolProjectionEnvironmentMaterial,
  RuntimeToolProjectionInstructionManifest,
  type ToolCapabilityHandoffApprovalSource,
  type RuntimeCapabilityProjectionStatusValue,
} from '../domain/tooling/index.js';
import { HandoffPackagePlanManifest } from '../domain/handoff/index.js';
import type {
  ContextAssemblyPlan,
  McpLoadPlanItem,
  SkillLoadPlanItem,
  ToolLoadPlanItem,
} from './chat-runtime-assembly.js';
import type { ChatRuntimeManifestSnapshot } from './chat-runtime-manifest.js';
import type { RuntimeFilesystemSandboxPolicy } from './runtime-filesystem-sandbox.js';

export type RuntimeProjectedItemStatus =
  RuntimeCapabilityProjectionStatusValue;

export {
  RuntimeProjectedStatus,
};

export interface RuntimeSkillProjection {
  readonly name: string;
  readonly status: RuntimeProjectedItemStatus;
  readonly loadMode?: string;
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly description?: string;
}

export interface RuntimeMcpApprovalDescriptor {
  readonly serverName: string;
  readonly reason: string;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export interface RuntimeMcpProjection {
  readonly name: string;
  readonly serverName: string;
  readonly status: RuntimeProjectedItemStatus;
  readonly transport?: string;
  readonly command?: string;
  readonly allowedTools?: readonly string[];
  readonly blockedTools?: readonly string[];
  readonly resources?: readonly string[];
  readonly prompts?: readonly string[];
  readonly requiresApproval: boolean;
  readonly approvalDescriptor?: RuntimeMcpApprovalDescriptor;
  readonly description?: string;
}

export interface RuntimeNativeToolProjection {
  readonly capability: string;
  readonly name: string;
  readonly status: RuntimeProjectedItemStatus;
  readonly reason: string;
}

export interface RuntimeToolProjection {
  readonly kind: 'runtime-tool-projection';
  readonly surface: ExecutionSurface | 'workflow_ai_client';
  readonly planId: string;
  readonly agentId?: string;
  readonly skills: readonly RuntimeSkillProjection[];
  readonly mcps: readonly RuntimeMcpProjection[];
  readonly nativeTools: readonly RuntimeNativeToolProjection[];
  readonly requiredApprovals: readonly string[];
  readonly environment: Readonly<Record<string, string>>;
}

export interface RuntimeToolProjectionInput {
  readonly surface: ExecutionSurface | 'workflow_ai_client';
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly manifest?: ChatRuntimeManifestSnapshot;
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface RuntimeToolProjectionMaterialSource {
  material(input: RuntimeToolProjectionInput): RuntimeCapabilityProjectionMaterial;
}

export interface RuntimeToolProjectionHandoffApprovalProjection {
  project(input: {
    readonly plan: ContextAssemblyPlan;
  }): ToolCapabilityHandoffApprovalSource | undefined;
}

export interface RuntimeToolProjectionEnvironmentInput {
  readonly plan: ContextAssemblyPlan;
  readonly manifest?: ChatRuntimeManifestSnapshot;
  readonly material: RuntimeCapabilityProjectionMaterial;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface RuntimeToolProjectionEnvironmentInputAssembly {
  assemble(input: {
    readonly projectionInput: RuntimeToolProjectionInput;
    readonly material: RuntimeCapabilityProjectionMaterial;
  }): RuntimeToolProjectionEnvironmentInput;
}

export class DefaultRuntimeToolProjectionEnvironmentInputAssembler
implements RuntimeToolProjectionEnvironmentInputAssembly {
  assemble(input: {
    readonly projectionInput: RuntimeToolProjectionInput;
    readonly material: RuntimeCapabilityProjectionMaterial;
  }): RuntimeToolProjectionEnvironmentInput {
    return {
      plan: input.projectionInput.assemblyPlan,
      manifest: input.projectionInput.manifest,
      material: input.material,
      runtimeSandbox: input.projectionInput.runtimeSandbox,
    };
  }
}

export interface RuntimeToolProjectionEnvironmentProjection {
  environment(input: RuntimeToolProjectionEnvironmentInput): Record<string, string>;
}

export interface RuntimeToolProjectionAssemblyInput {
  readonly source: RuntimeToolProjectionInput;
  readonly material: RuntimeCapabilityProjectionMaterial;
  readonly environment: Record<string, string>;
}

export interface RuntimeToolProjectionAssembly {
  assemble(input: RuntimeToolProjectionAssemblyInput): RuntimeToolProjection;
}

export class DefaultRuntimeToolProjectionAssembler implements RuntimeToolProjectionAssembly {
  assemble(input: RuntimeToolProjectionAssemblyInput): RuntimeToolProjection {
    return {
      kind: 'runtime-tool-projection',
      surface: input.source.surface,
      planId: input.material.planId(),
      agentId: input.material.agentId(),
      skills: input.material.skills(),
      mcps: input.material.mcps(),
      nativeTools: input.material.nativeTools(),
      requiredApprovals: input.material.requiredApprovals(),
      environment: input.environment,
    };
  }
}

const copyArray = <T>(items: readonly T[] | undefined): readonly T[] | undefined =>
  items ? [...items] : undefined;

function cloneSkillProjection(skill: RuntimeSkillProjection): RuntimeSkillProjection {
  return { ...skill };
}

function cloneMcpProjection(mcp: RuntimeMcpProjection): RuntimeMcpProjection {
  return {
    ...mcp,
    allowedTools: copyArray(mcp.allowedTools),
    blockedTools: copyArray(mcp.blockedTools),
    resources: copyArray(mcp.resources),
    prompts: copyArray(mcp.prompts),
    approvalDescriptor: mcp.approvalDescriptor ? { ...mcp.approvalDescriptor } : undefined,
  };
}

function cloneNativeToolProjection(tool: RuntimeNativeToolProjection): RuntimeNativeToolProjection {
  return { ...tool };
}

function cloneRuntimeToolProjection(projection: RuntimeToolProjection): RuntimeToolProjection {
  return {
    ...projection,
    skills: projection.skills.map(cloneSkillProjection),
    mcps: projection.mcps.map(cloneMcpProjection),
    nativeTools: projection.nativeTools.map(cloneNativeToolProjection),
    requiredApprovals: [...projection.requiredApprovals],
    environment: { ...projection.environment },
  };
}

export class RuntimeSkillProjectionItem {
  private readonly snapshot: RuntimeSkillProjection;

  constructor(snapshot: RuntimeSkillProjection) {
    this.snapshot = cloneSkillProjection(snapshot);
  }

  static fromLoad(skill: SkillLoadPlanItem): RuntimeSkillProjectionItem {
    return new RuntimeSkillProjectionItem(SkillProjection.fromLoad(skill).snapshot());
  }

  instructionLine(): string {
    return RuntimeSkillProjectionInstruction.from(this.snapshot).line();
  }

  toSnapshot(): RuntimeSkillProjection {
    return cloneSkillProjection(this.snapshot);
  }
}

export class RuntimeMcpProjectionItem {
  private readonly snapshot: RuntimeMcpProjection;

  constructor(snapshot: RuntimeMcpProjection) {
    this.snapshot = cloneMcpProjection(snapshot);
  }

  static fromLoad(mcp: McpLoadPlanItem): RuntimeMcpProjectionItem {
    return new RuntimeMcpProjectionItem(McpProjection.fromLoad(mcp).snapshot());
  }

  matches(serverName: string): boolean {
    return McpProjection.fromSnapshot(this.snapshot).matches(serverName);
  }

  instructionLine(): string {
    return RuntimeMcpProjectionInstruction.from(this.snapshot).line();
  }

  toSnapshot(): RuntimeMcpProjection {
    return cloneMcpProjection(this.snapshot);
  }
}

export class RuntimeNativeToolProjectionItem {
  private readonly snapshot: RuntimeNativeToolProjection;

  constructor(snapshot: RuntimeNativeToolProjection) {
    this.snapshot = cloneNativeToolProjection(snapshot);
  }

  static fromLoad(tool: ToolLoadPlanItem): RuntimeNativeToolProjectionItem {
    return new RuntimeNativeToolProjectionItem(NativeToolProjection.fromLoad(tool).snapshot());
  }

  instructionLine(): string {
    return RuntimeNativeToolProjectionInstruction.from(this.snapshot).line();
  }

  toSnapshot(): RuntimeNativeToolProjection {
    return cloneNativeToolProjection(this.snapshot);
  }
}

export class RuntimeToolProjectionManifest {
  private readonly snapshot?: RuntimeToolProjection;

  private constructor(snapshot?: RuntimeToolProjection) {
    this.snapshot = snapshot ? cloneRuntimeToolProjection(snapshot) : undefined;
  }

  static from(input: RuntimeToolProjectionInput): RuntimeToolProjectionManifest {
    return new RuntimeToolProjectionManifest(new RuntimeToolProjectionProjector().project(input));
  }

  static fromSnapshot(projection: RuntimeToolProjection): RuntimeToolProjectionManifest {
    return new RuntimeToolProjectionManifest(projection);
  }

  static fromOptional(projection: RuntimeToolProjection | undefined): RuntimeToolProjectionManifest {
    return new RuntimeToolProjectionManifest(projection);
  }

  instructions(): string {
    return this.select({
      absent: () => '',
      present: (projection) => RuntimeToolProjectionInstructionManifest.from({
        surface: projection.surface,
        agentId: projection.agentId,
        skills: projection.skills,
        mcps: projection.mcps,
        nativeTools: projection.nativeTools,
        requiredApprovals: projection.requiredApprovals,
      }).text(),
    });
  }

  environment(): Record<string, string> {
    return this.select({
      absent: () => ({}),
      present: (projection) => ({ ...projection.environment }),
    });
  }

  mcpFor(serverName: string): RuntimeMcpProjectionItem | undefined {
    return this.select({
      absent: () => undefined,
      present: (projection) => {
        const mcp = RuntimeCapabilityProjectionMaterial.fromSnapshot({
          planId: projection.planId,
          agentId: projection.agentId,
          skills: projection.skills,
          mcps: projection.mcps,
          nativeTools: projection.nativeTools,
          requiredApprovals: projection.requiredApprovals,
        }).mcpFor(serverName);

        return mcp ? new RuntimeMcpProjectionItem(mcp) : undefined;
      },
    });
  }

  toSnapshot(): RuntimeToolProjection {
    return this.select({
      absent: () => RuntimeToolProjectionManifest.emptyProjection(),
      present: (projection) => projection,
    });
  }

  private select<T>(selection: RuntimeToolProjectionManifestSelection<T>): T {
    return this.snapshot
      ? selection.present(cloneRuntimeToolProjection(this.snapshot))
      : selection.absent();
  }

  private static emptyProjection(): RuntimeToolProjection {
    return {
      kind: 'runtime-tool-projection',
      surface: 'workflow_ai_client',
      planId: '__runtime_tool_projection_absent__',
      skills: [],
      mcps: [],
      nativeTools: [],
      requiredApprovals: [],
      environment: {},
    };
  }
}

interface RuntimeToolProjectionManifestSelection<T> {
  absent(): T;
  present(projection: RuntimeToolProjection): T;
}

export class RuntimeToolProjectionProjector {
  constructor(
    private readonly materialSource: RuntimeToolProjectionMaterialSource =
      new RuntimeToolProjectionAssemblyMaterialSource(),
    private readonly environmentProjection: RuntimeToolProjectionEnvironmentProjection =
      new RuntimeToolProjectionEnvironmentProjector(),
    private readonly environmentInputAssembler: RuntimeToolProjectionEnvironmentInputAssembly =
      new DefaultRuntimeToolProjectionEnvironmentInputAssembler(),
    private readonly projectionAssembler: RuntimeToolProjectionAssembly =
      new DefaultRuntimeToolProjectionAssembler(),
  ) {}

  project(input: RuntimeToolProjectionInput): RuntimeToolProjection {
    const material = this.materialSource.material(input);
    const environment = this.environmentProjection.environment(this.environmentInputAssembler.assemble({
      projectionInput: input,
      material,
    }));
    return this.projectionAssembler.assemble({
      source: input,
      material,
      environment,
    });
  }
}

export class RuntimeToolProjectionAssemblyMaterialSource implements RuntimeToolProjectionMaterialSource {
  constructor(
    private readonly handoffApprovalProjection: RuntimeToolProjectionHandoffApprovalProjection =
      new RuntimeToolProjectionHandoffApprovalProjector(),
  ) {}

  material(input: RuntimeToolProjectionInput): RuntimeCapabilityProjectionMaterial {
    return RuntimeToolProjectionSourceMaterial.fromAssembly({
      plan: input.assemblyPlan,
      handoffApproval: this.handoffApprovalProjection.project({ plan: input.assemblyPlan }),
    }).material();
  }
}

export class RuntimeToolProjectionHandoffApprovalProjector
implements RuntimeToolProjectionHandoffApprovalProjection {
  project(input: {
    readonly plan: ContextAssemblyPlan;
  }): ToolCapabilityHandoffApprovalSource | undefined {
    return HandoffPackagePlanManifest.fromOptionalPlan(input.plan.handoff);
  }
}

export class RuntimeToolProjectionEnvironmentProjector implements RuntimeToolProjectionEnvironmentProjection {
  environment(input: RuntimeToolProjectionEnvironmentInput): Record<string, string> {
    return RuntimeToolProjectionEnvironmentMaterial.from({
      projectionId: input.plan.id,
      agentId: input.plan.agentClaim?.agentId,
      manifestId: input.manifest?.id,
      skills: input.material.skills(),
      mcps: input.material.mcps(),
      nativeTools: input.material.nativeTools(),
      requiredApprovals: input.material.requiredApprovals(),
      runtimeSandbox: input.runtimeSandbox,
    }).environment();
  }
}

class RuntimeToolProjectionSourceMaterial {
  private constructor(private readonly materialValue: RuntimeCapabilityProjectionMaterial) {}

  static fromAssembly(input: {
    readonly plan: ContextAssemblyPlan;
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
  }): RuntimeToolProjectionSourceMaterial {
    const { plan } = input;
    return new RuntimeToolProjectionSourceMaterial(RuntimeCapabilityProjectionMaterial.fromLoads({
      planId: plan.id,
      agentId: plan.agentClaim?.agentId,
      loads: {
        toolLoads: plan.toolLoads,
        skillLoads: plan.skillLoads,
        mcpLoads: plan.mcpLoads,
        assistantHookLoads: plan.assistantHookLoads,
        runtimePolicyHookLoads: plan.runtimePolicyHookLoads,
      },
      handoffApproval: input.handoffApproval,
      mcpApprovalName: 'serverName',
    }));
  }

  material(): RuntimeCapabilityProjectionMaterial {
    return RuntimeCapabilityProjectionMaterial.fromSnapshot(this.materialValue.snapshot());
  }

  planId(): string {
    return this.materialValue.planId();
  }

  agentId(): string | undefined {
    return this.materialValue.agentId();
  }

  skills(): readonly RuntimeSkillProjection[] {
    return this.materialValue.skills();
  }

  mcps(): readonly RuntimeMcpProjection[] {
    return this.materialValue.mcps();
  }

  nativeTools(): readonly RuntimeNativeToolProjection[] {
    return this.materialValue.nativeTools();
  }

  requiredApprovals(): readonly string[] {
    return this.materialValue.requiredApprovals();
  }
}

export function projectRuntimeTools(input: {
  readonly surface: ExecutionSurface | 'workflow_ai_client';
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly manifest?: ChatRuntimeManifestSnapshot;
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}): RuntimeToolProjection {
  return new RuntimeToolProjectionProjector().project(input);
}

export function runtimeToolProjectionInstructions(
  projection: RuntimeToolProjection | undefined,
): string {
  return RuntimeToolProjectionManifest.fromOptional(projection).instructions();
}

export function runtimeToolProjectionEnvironment(
  projection: RuntimeToolProjection | undefined,
): Record<string, string> {
  return RuntimeToolProjectionManifest.fromOptional(projection).environment();
}

export function runtimeMcpProjectionFor(
  projection: RuntimeToolProjection | undefined,
  serverName: string,
): RuntimeMcpProjection | undefined {
  return RuntimeToolProjectionManifest.fromOptional(projection).mcpFor(serverName)?.toSnapshot();
}
