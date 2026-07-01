import {
  RuntimeCapabilityProjectionStatus,
  RuntimeMcpProjectionIdentity,
  type RuntimeCapabilityProjectionApprovalDescriptorSnapshot,
  type RuntimeCapabilityProjectionStatusValue,
} from './runtime-capability-projection-status.js';
import {
  ToolCapabilityLoadMaterial,
  type ToolCapabilityProvisioningAssistantHookLoad,
  type ToolCapabilityProvisioningMcpLoad,
  type ToolCapabilityProvisioningRuntimePolicyHookLoad,
  type ToolCapabilityProvisioningSkillLoad,
  type ToolCapabilityProvisioningToolLoad,
} from './tool-capability-provisioning.js';
import type {
  ToolCapabilityHandoffApprovalSource,
} from './tool-capability-access.js';
import {
  RuntimeFilesystemMountInventory,
  type RuntimeFilesystemSandboxPolicy,
} from './runtime-filesystem-sandbox.js';

export interface SkillProjectionSnapshot {
  readonly name: string;
  readonly status: RuntimeCapabilityProjectionStatusValue;
  readonly loadMode?: string;
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly description?: string;
}

export interface McpApprovalExposureSnapshot extends RuntimeCapabilityProjectionApprovalDescriptorSnapshot {}

export interface McpProjectionSnapshot {
  readonly name: string;
  readonly serverName: string;
  readonly status: RuntimeCapabilityProjectionStatusValue;
  readonly transport?: string;
  readonly command?: string;
  readonly allowedTools?: readonly string[];
  readonly blockedTools?: readonly string[];
  readonly resources?: readonly string[];
  readonly prompts?: readonly string[];
  readonly requiresApproval: boolean;
  readonly approvalDescriptor?: McpApprovalExposureSnapshot;
  readonly description?: string;
}

export interface NativeToolProjectionSnapshot {
  readonly capability: string;
  readonly name: string;
  readonly status: RuntimeCapabilityProjectionStatusValue;
  readonly reason: string;
}

export interface CapabilityProjectionSnapshot {
  readonly planId: string;
  readonly agentId?: string;
  readonly skills: readonly SkillProjectionSnapshot[];
  readonly mcps: readonly McpProjectionSnapshot[];
  readonly nativeTools: readonly NativeToolProjectionSnapshot[];
  readonly requiredApprovals: readonly string[];
}

export interface RuntimeCapabilityProjectionMaterialSnapshot extends CapabilityProjectionSnapshot {}

export interface RuntimeToolProjectionEnvironmentSource {
  readonly projectionId: string;
  readonly agentId?: string;
  readonly manifestId?: string;
  readonly skills: readonly SkillProjectionSnapshot[];
  readonly mcps: readonly McpProjectionSnapshot[];
  readonly nativeTools: readonly NativeToolProjectionSnapshot[];
  readonly requiredApprovals: readonly string[];
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface CapabilityProjectionLoadSet {
  readonly toolLoads: readonly ToolCapabilityProvisioningToolLoad[];
  readonly skillLoads: readonly ToolCapabilityProvisioningSkillLoad[];
  readonly mcpLoads: readonly ToolCapabilityProvisioningMcpLoad[];
  readonly assistantHookLoads: readonly ToolCapabilityProvisioningAssistantHookLoad[];
  readonly runtimePolicyHookLoads: readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[];
}

export class SkillProjection {
  private constructor(private readonly value: SkillProjectionSnapshot) {}

  static fromLoad(skill: ToolCapabilityProvisioningSkillLoad): SkillProjection {
    return new SkillProjection({
      name: skill.name,
      status: RuntimeCapabilityProjectionStatus.fromDecision(skill.status).toSnapshot(),
      loadMode: skill.loadMode,
      packageRef: skill.packageRef,
      descriptorPath: skill.descriptorPath,
      description: skill.description,
    });
  }

  snapshot(): SkillProjectionSnapshot {
    return { ...this.value };
  }
}

export class McpProjection {
  private constructor(private readonly value: McpProjectionSnapshot) {}

  static fromLoad(mcp: ToolCapabilityProvisioningMcpLoad): McpProjection {
    const status = RuntimeCapabilityProjectionStatus.fromDecision(mcp.status, mcp.requiresApproval);
    const identity = RuntimeMcpProjectionIdentity.from({
      name: mcp.name,
      serverName: mcp.serverName,
    });
    const capabilitySnapshot = mcp.capabilitySnapshot;
    const access = status.accessFor({
      tools: capabilitySnapshot?.tools,
      resources: capabilitySnapshot?.resources,
      prompts: capabilitySnapshot?.prompts,
    });
    return new McpProjection({
      name: mcp.name,
      serverName: identity.serverName(),
      status: status.toSnapshot(),
      transport: mcp.transport,
      command: mcp.command,
      allowedTools: access.allowedTools(),
      blockedTools: access.blockedTools(),
      resources: access.resources(),
      prompts: access.prompts(),
      requiresApproval: status.requiresApproval(),
      approvalDescriptor: status.approvalDescriptorFor({
        serverName: identity.serverName(),
        reason: mcp.reason,
        descriptorHash: capabilitySnapshot?.descriptorHash,
        approvedDescriptorHash: capabilitySnapshot?.approvedDescriptorHash,
        source: capabilitySnapshot?.source,
        approvedSource: capabilitySnapshot?.approvedSource,
        version: capabilitySnapshot?.version,
        approvedVersion: capabilitySnapshot?.approvedVersion,
      }),
      description: mcp.description,
    });
  }

  static fromSnapshot(snapshot: McpProjectionSnapshot): McpProjection {
    return new McpProjection(cloneMcpProjection(snapshot));
  }

  matches(serverName: string): boolean {
    return RuntimeMcpProjectionIdentity.from({
      name: this.value.name,
      serverName: this.value.serverName,
    }).matches(serverName);
  }

  snapshot(): McpProjectionSnapshot {
    return cloneMcpProjection(this.value);
  }
}

export class RuntimeMcpProjectionCatalog {
  private constructor(private readonly values: readonly McpProjectionSnapshot[]) {}

  static from(mcps: readonly McpProjectionSnapshot[]): RuntimeMcpProjectionCatalog {
    return new RuntimeMcpProjectionCatalog(mcps.map(cloneMcpProjection));
  }

  find(serverName: string): McpProjectionSnapshot | undefined {
    return this.projections()
      .find(projection => projection.matches(serverName))
      ?.snapshot();
  }

  private projections(): readonly McpProjection[] {
    return this.values.map(McpProjection.fromSnapshot);
  }
}

export class NativeToolProjection {
  private constructor(private readonly value: NativeToolProjectionSnapshot) {}

  static fromLoad(tool: ToolCapabilityProvisioningToolLoad): NativeToolProjection {
    return new NativeToolProjection({
      capability: tool.capability,
      name: tool.name,
      status: RuntimeCapabilityProjectionStatus.fromDecision(tool.status).toSnapshot(),
      reason: tool.reason,
    });
  }

  snapshot(): NativeToolProjectionSnapshot {
    return { ...this.value };
  }
}

export class CapabilityProjection {
  private constructor(private readonly value: CapabilityProjectionSnapshot) {}

  static fromLoads(input: {
    readonly planId: string;
    readonly agentId?: string;
    readonly loads: CapabilityProjectionLoadSet;
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): CapabilityProjection {
    return new CapabilityProjection({
      planId: input.planId,
      agentId: input.agentId,
      skills: input.loads.skillLoads.map(skill => SkillProjection.fromLoad(skill).snapshot()),
      mcps: input.loads.mcpLoads.map(mcp => McpProjection.fromLoad(mcp).snapshot()),
      nativeTools: input.loads.toolLoads.map(tool => NativeToolProjection.fromLoad(tool).snapshot()),
      requiredApprovals: ToolCapabilityLoadMaterial.fromLoads(input.loads).requiredApprovals({
        handoffApproval: input.handoffApproval,
        handoffNeedsApproval: input.handoffNeedsApproval,
        mcpApprovalName: input.mcpApprovalName,
      }),
    });
  }

  snapshot(): CapabilityProjectionSnapshot {
    return {
      planId: this.value.planId,
      agentId: this.value.agentId,
      skills: this.value.skills.map(cloneSkillProjection),
      mcps: this.value.mcps.map(cloneMcpProjection),
      nativeTools: this.value.nativeTools.map(cloneNativeToolProjection),
      requiredApprovals: [...this.value.requiredApprovals],
    };
  }

  runtimeMaterial(): RuntimeCapabilityProjectionMaterial {
    return RuntimeCapabilityProjectionMaterial.fromSnapshot(this.snapshot());
  }
}

export class RuntimeCapabilityProjectionMaterial {
  private constructor(private readonly value: RuntimeCapabilityProjectionMaterialSnapshot) {}

  static fromLoads(input: {
    readonly planId: string;
    readonly agentId?: string;
    readonly loads: CapabilityProjectionLoadSet;
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): RuntimeCapabilityProjectionMaterial {
    return CapabilityProjection.fromLoads(input).runtimeMaterial();
  }

  static fromSnapshot(snapshot: RuntimeCapabilityProjectionMaterialSnapshot): RuntimeCapabilityProjectionMaterial {
    return new RuntimeCapabilityProjectionMaterial(cloneCapabilityProjection(snapshot));
  }

  planId(): string {
    return this.value.planId;
  }

  agentId(): string | undefined {
    return this.value.agentId;
  }

  skills(): readonly SkillProjectionSnapshot[] {
    return this.value.skills.map(cloneSkillProjection);
  }

  mcps(): readonly McpProjectionSnapshot[] {
    return this.value.mcps.map(cloneMcpProjection);
  }

  mcpFor(serverName: string): McpProjectionSnapshot | undefined {
    return RuntimeMcpProjectionCatalog.from(this.value.mcps).find(serverName);
  }

  nativeTools(): readonly NativeToolProjectionSnapshot[] {
    return this.value.nativeTools.map(cloneNativeToolProjection);
  }

  requiredApprovals(): readonly string[] {
    return [...this.value.requiredApprovals];
  }

  snapshot(): RuntimeCapabilityProjectionMaterialSnapshot {
    return cloneCapabilityProjection(this.value);
  }
}

export class RuntimeToolProjectionEnvironmentMaterial {
  private constructor(private readonly source: RuntimeToolProjectionEnvironmentSource) {}

  static from(source: RuntimeToolProjectionEnvironmentSource): RuntimeToolProjectionEnvironmentMaterial {
    return new RuntimeToolProjectionEnvironmentMaterial(cloneEnvironmentSource(source));
  }

  environment(): Record<string, string> {
    return {
      COLLAB_RUNTIME_TOOL_PROJECTION_ID: this.source.projectionId,
      COLLAB_RUNTIME_AGENT_ID: this.source.agentId ?? '',
      COLLAB_RUNTIME_SKILLS: JSON.stringify(this.source.skills),
      COLLAB_RUNTIME_MCPS: JSON.stringify(this.source.mcps),
      COLLAB_RUNTIME_NATIVE_TOOLS: JSON.stringify(this.source.nativeTools),
      COLLAB_RUNTIME_REQUIRED_APPROVALS: JSON.stringify(this.source.requiredApprovals),
      COLLAB_RUNTIME_MANIFEST_ID: this.source.manifestId ?? '',
      COLLAB_RUNTIME_MOUNTS: RuntimeFilesystemMountInventory.fromPolicy(this.source.runtimeSandbox).environmentValue(),
    };
  }
}

function copyArray<T>(items: readonly T[] | undefined): readonly T[] | undefined {
  return items ? [...items] : undefined;
}

function cloneCapabilityProjection(snapshot: RuntimeCapabilityProjectionMaterialSnapshot): RuntimeCapabilityProjectionMaterialSnapshot {
  return {
    planId: snapshot.planId,
    agentId: snapshot.agentId,
    skills: snapshot.skills.map(cloneSkillProjection),
    mcps: snapshot.mcps.map(cloneMcpProjection),
    nativeTools: snapshot.nativeTools.map(cloneNativeToolProjection),
    requiredApprovals: [...snapshot.requiredApprovals],
  };
}

function cloneSkillProjection(skill: SkillProjectionSnapshot): SkillProjectionSnapshot {
  return { ...skill };
}

function cloneMcpProjection(mcp: McpProjectionSnapshot): McpProjectionSnapshot {
  return {
    ...mcp,
    allowedTools: copyArray(mcp.allowedTools),
    blockedTools: copyArray(mcp.blockedTools),
    resources: copyArray(mcp.resources),
    prompts: copyArray(mcp.prompts),
    approvalDescriptor: mcp.approvalDescriptor ? { ...mcp.approvalDescriptor } : undefined,
  };
}

function cloneNativeToolProjection(tool: NativeToolProjectionSnapshot): NativeToolProjectionSnapshot {
  return { ...tool };
}

function cloneEnvironmentSource(source: RuntimeToolProjectionEnvironmentSource): RuntimeToolProjectionEnvironmentSource {
  return {
    projectionId: source.projectionId,
    agentId: source.agentId,
    manifestId: source.manifestId,
    skills: source.skills.map(cloneSkillProjection),
    mcps: source.mcps.map(cloneMcpProjection),
    nativeTools: source.nativeTools.map(cloneNativeToolProjection),
    requiredApprovals: [...source.requiredApprovals],
    runtimeSandbox: source.runtimeSandbox,
  };
}
