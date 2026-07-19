import type {
  ToolCapabilityAccess,
} from './tool-capability-access.js';
import type {
  ToolCapabilityHandoffApprovalSource,
} from './tool-capability-access.js';
import type {
  McpDescriptorPinApproval,
  McpDescriptorCapabilitySnapshot,
  McpDescriptorPinSubject,
} from './mcp-descriptor-pin-policy.js';
import {
  McpDescriptorPinDecision,
} from './mcp-descriptor-pin-policy.js';
import type {
  ToolCapabilityManifest,
  SelectedToolCapabilities,
  ToolCapabilityDecisionStatus,
  ToolCapabilitySetSnapshot,
} from './tool-capability-set.js';
import { ToolCapabilitySet } from './tool-capability-set.js';

export type ToolCapabilityProvisioningSource =
  | 'team-settings'
  | 'compiled-artifact'
  | 'runtime-builtin'
  | 'local-inventory'
  | 'dynamic-fallback';

export type WorkspaceEditCapabilityMode = 'disabled' | 'proposalOnly' | 'allowed';

export interface NativeToolCapabilityPolicy {
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
  readonly workspaceEdit?: WorkspaceEditCapabilityMode;
}

export interface ToolCapabilityProvisioningDecision {
  readonly id: string;
  readonly name: string;
  readonly source: ToolCapabilityProvisioningSource;
  readonly reason: string;
  readonly status: ToolCapabilityDecisionStatus;
}

export interface ToolCapabilityProvisioningToolLoad extends ToolCapabilityProvisioningDecision {
  readonly capability: string;
}

export interface ToolCapabilityProvisioningSkillRef {
  readonly name: string;
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly description?: string;
  readonly loadMode?: ToolCapabilityProvisioningSkillLoad['loadMode'];
  readonly policyOverlay?: unknown;
}

export interface ToolCapabilityProvisioningSkillLoad extends ToolCapabilityProvisioningDecision {
  readonly loadMode: 'descriptor' | 'progressive' | 'body' | 'script';
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly description?: string;
  readonly policyOverlay?: unknown;
}

export interface ToolCapabilityProvisioningMcpCapabilitySnapshot extends McpDescriptorCapabilitySnapshot {
  readonly tools: readonly string[];
  readonly resources: readonly string[];
  readonly prompts: readonly string[];
}

export interface ToolCapabilityProvisioningMcpRef extends McpDescriptorPinSubject {
  readonly name: string;
  readonly transport?: string;
  readonly command?: string;
  readonly serverName?: string;
  readonly description?: string;
  readonly capabilitySnapshot?: ToolCapabilityProvisioningMcpCapabilitySnapshot;
}

export interface ToolCapabilityProvisioningMcpLoad extends ToolCapabilityProvisioningDecision {
  readonly transport?: string;
  readonly command?: string;
  readonly serverName?: string;
  readonly capabilitySnapshot?: ToolCapabilityProvisioningMcpCapabilitySnapshot;
  readonly description?: string;
  readonly requiresApproval: boolean;
}

export interface ToolCapabilityProvisioningAssistantHookRef {
  readonly name: string;
  readonly path?: string;
  readonly description?: string;
  readonly trigger?: ToolCapabilityProvisioningAssistantHookLoad['trigger'];
  readonly loadMode?: ToolCapabilityProvisioningAssistantHookLoad['loadMode'];
  readonly policyOverlay?: unknown;
}

export interface ToolCapabilityProvisioningAssistantHookLoad extends ToolCapabilityProvisioningDecision {
  readonly trigger: 'manual' | 'workflow_event' | 'tool_assist';
  readonly loadMode: 'descriptor' | 'script';
  readonly path?: string;
  readonly description?: string;
  readonly policyOverlay?: unknown;
}

export interface ToolCapabilityProvisioningRuntimePolicyHookLoad extends ToolCapabilityProvisioningDecision {
  readonly event:
    | 'before_context_assembly'
    | 'before_subagent_start'
    | 'before_tool_use'
    | 'after_tool_result'
    | 'before_workspace_edit'
    | 'before_response_commit'
    | 'after_run_completed';
}

export interface ToolCapabilityProvisioningAgent {
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly ToolCapabilityProvisioningSkillRef[];
  readonly mcpRefs?: readonly ToolCapabilityProvisioningMcpRef[];
  readonly assistantHookRefs?: readonly ToolCapabilityProvisioningAssistantHookRef[];
}

export interface ToolCapabilityProvisioningInput {
  readonly toolPolicy: NativeToolCapabilityPolicy;
  readonly routePolicy: {
    readonly requiresWorkspaceEditApprovalHook: boolean;
  };
  readonly handoff?: {
    readonly required: boolean;
  };
  readonly agent?: ToolCapabilityProvisioningAgent;
  readonly agentSource?: ToolCapabilityProvisioningSource;
}

export interface ToolCapabilityProvisioningRouteRequirementSource {
  requiresWorkspaceEditApprovalHook(): boolean;
}

export interface ToolCapabilityProvisioningRequestSource {
  readonly toolPolicy: NativeToolCapabilityPolicy;
  readonly routeRequirement: ToolCapabilityProvisioningRouteRequirementSource;
  readonly handoff?: unknown;
  readonly agent?: ToolCapabilityProvisioningAgent;
  readonly agentSource?: ToolCapabilityProvisioningSource;
}

export class ToolCapabilityProvisioningRequest {
  private constructor(private readonly input: ToolCapabilityProvisioningInput) {}

  static fromRuntimeSources(source: ToolCapabilityProvisioningRequestSource): ToolCapabilityProvisioningRequest {
    return new ToolCapabilityProvisioningRequest({
      toolPolicy: {
        webSearch: source.toolPolicy.webSearch,
        browserFetch: source.toolPolicy.browserFetch,
        workspaceEdit: source.toolPolicy.workspaceEdit,
      },
      routePolicy: {
        requiresWorkspaceEditApprovalHook: source.routeRequirement.requiresWorkspaceEditApprovalHook(),
      },
      handoff: ToolCapabilityHandoffProvision.fromRuntimeHandoff({
        handoff: source.handoff,
      }).provisioningInput(),
      agent: cloneUnknown(source.agent),
      agentSource: source.agentSource,
    });
  }

  provisioningInput(): ToolCapabilityProvisioningInput {
    return {
      ...this.input,
      toolPolicy: { ...this.input.toolPolicy },
      routePolicy: { ...this.input.routePolicy },
      agent: cloneUnknown(this.input.agent),
    };
  }
}

export class ToolCapabilityHandoffProvision {
  private constructor(private readonly requiredValue: boolean) {}

  static fromRuntimeHandoff(input: {
    readonly handoff?: unknown;
  }): ToolCapabilityHandoffProvision {
    return new ToolCapabilityHandoffProvision(input.handoff !== undefined);
  }

  required(): boolean {
    return this.requiredValue;
  }

  provisioningInput(): ToolCapabilityProvisioningInput['handoff'] | undefined {
    return this.required()
      ? { required: true }
      : undefined;
  }
}

export interface ToolCapabilityRuntimePolicyHookRequirementSnapshot {
  readonly requiresWorkspaceRootValidation: boolean;
  readonly requiresHandoffPackageValidation: boolean;
  readonly requiresToolGuard: boolean;
  readonly requiresWorkspaceEditApproval: boolean;
  readonly requiresOutputContractValidation: boolean;
}

export class ToolCapabilityRuntimePolicyHookRequirement {
  private constructor(private readonly value: ToolCapabilityRuntimePolicyHookRequirementSnapshot) {}

  static from(input: ToolCapabilityProvisioningInput): ToolCapabilityRuntimePolicyHookRequirement {
    return new ToolCapabilityRuntimePolicyHookRequirement({
      requiresWorkspaceRootValidation: true,
      requiresHandoffPackageValidation: input.handoff !== undefined,
      requiresToolGuard: toolPolicyUsesNetworkContext(input.toolPolicy),
      requiresWorkspaceEditApproval: input.routePolicy.requiresWorkspaceEditApprovalHook,
      requiresOutputContractValidation: true,
    });
  }

  requiresWorkspaceRootValidation(): boolean {
    return this.value.requiresWorkspaceRootValidation;
  }

  requiresHandoffPackageValidation(): boolean {
    return this.value.requiresHandoffPackageValidation;
  }

  requiresToolGuard(): boolean {
    return this.value.requiresToolGuard;
  }

  requiresWorkspaceEditApproval(): boolean {
    return this.value.requiresWorkspaceEditApproval;
  }

  requiresOutputContractValidation(): boolean {
    return this.value.requiresOutputContractValidation;
  }

  snapshot(): ToolCapabilityRuntimePolicyHookRequirementSnapshot {
    return { ...this.value };
  }
}

export class ToolCapabilityNativeToolLoadSet {
  private constructor(private readonly loadsValue: readonly ToolCapabilityProvisioningToolLoad[]) {}

  static fromPolicy(toolPolicy: NativeToolCapabilityPolicy): ToolCapabilityNativeToolLoadSet {
    const loads: ToolCapabilityProvisioningToolLoad[] = [];

    if (allowsWebSearch(toolPolicy)) {
      loads.push(webFetchToolLoad());
    }

    if (allowsBrowserFetch(toolPolicy)) {
      loads.push(browserFetchToolLoad());
    }

    if (exposesWorkspaceEditTool(toolPolicy)) {
      loads.push(workspaceEditToolLoad(toolPolicy));
    }

    return new ToolCapabilityNativeToolLoadSet(loads);
  }

  loads(): readonly ToolCapabilityProvisioningToolLoad[] {
    return this.loadsValue.map(cloneToolLoad);
  }
}

export class ToolCapabilityRuntimePolicyHookLoadSet {
  private constructor(private readonly loadsValue: readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[]) {}

  static fromRequirement(
    requirement: ToolCapabilityRuntimePolicyHookRequirement,
  ): ToolCapabilityRuntimePolicyHookLoadSet {
    const loads: ToolCapabilityProvisioningRuntimePolicyHookLoad[] = [];

    if (requirement.requiresWorkspaceRootValidation()) {
      loads.push(workspaceRootValidationHookLoad());
    }

    if (requirement.requiresHandoffPackageValidation()) {
      loads.push(handoffPackageValidationHookLoad());
    }

    if (requirement.requiresToolGuard()) {
      loads.push(...toolGuardHookLoads());
    }

    if (requirement.requiresWorkspaceEditApproval()) {
      loads.push(workspaceEditApprovalHookLoad());
    }

    if (requirement.requiresOutputContractValidation()) {
      loads.push(outputContractValidationHookLoad());
    }

    return new ToolCapabilityRuntimePolicyHookLoadSet(loads);
  }

  loads(): readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[] {
    return this.loadsValue.map(cloneRuntimePolicyHookLoad);
  }
}

export class ToolCapabilityAgentReferenceSet {
  private constructor(
    private readonly skillRefValues: readonly ToolCapabilityProvisioningSkillRef[],
    private readonly mcpRefValues: readonly ToolCapabilityProvisioningMcpRef[],
    private readonly assistantHookRefValues: readonly ToolCapabilityProvisioningAssistantHookRef[],
  ) {}

  static fromAgent(agent: ToolCapabilityProvisioningAgent | undefined): ToolCapabilityAgentReferenceSet {
    if (!agent) {
      return new ToolCapabilityAgentReferenceSet([], [], []);
    }

    return new ToolCapabilityAgentReferenceSet(
      skillRefsFromAgent(agent),
      mcpRefsFromAgent(agent),
      assistantHookRefsFromAgent(agent),
    );
  }

  skillRefs(): readonly ToolCapabilityProvisioningSkillRef[] {
    return this.skillRefValues.map(cloneSkillRef);
  }

  mcpRefs(): readonly ToolCapabilityProvisioningMcpRef[] {
    return this.mcpRefValues.map(cloneMcpRef);
  }

  assistantHookRefs(): readonly ToolCapabilityProvisioningAssistantHookRef[] {
    return this.assistantHookRefValues.map(cloneAssistantHookRef);
  }
}

export interface ToolCapabilityProvisioningPlan {
  readonly toolLoads: readonly ToolCapabilityProvisioningToolLoad[];
  readonly skillLoads: readonly ToolCapabilityProvisioningSkillLoad[];
  readonly mcpLoads: readonly ToolCapabilityProvisioningMcpLoad[];
  readonly assistantHookLoads: readonly ToolCapabilityProvisioningAssistantHookLoad[];
  readonly runtimePolicyHookLoads: readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[];
}

export class ToolCapabilityProvisioningOutcome {
  private constructor(private readonly value: ToolCapabilityProvisioningPlan) {}

  static from(plan: ToolCapabilityProvisioningPlan): ToolCapabilityProvisioningOutcome {
    return new ToolCapabilityProvisioningOutcome(cloneProvisioningPlan(plan));
  }

  toolLoads(): readonly ToolCapabilityProvisioningToolLoad[] {
    return this.value.toolLoads.map(cloneToolLoad);
  }

  skillLoads(): readonly ToolCapabilityProvisioningSkillLoad[] {
    return this.value.skillLoads.map(cloneSkillLoad);
  }

  mcpLoads(): readonly ToolCapabilityProvisioningMcpLoad[] {
    return this.value.mcpLoads.map(cloneMcpLoad);
  }

  assistantHookLoads(): readonly ToolCapabilityProvisioningAssistantHookLoad[] {
    return this.value.assistantHookLoads.map(cloneAssistantHookLoad);
  }

  runtimePolicyHookLoads(): readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[] {
    return this.value.runtimePolicyHookLoads.map(cloneRuntimePolicyHookLoad);
  }

  capabilitySetSnapshot(input?: {
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): ToolCapabilitySetSnapshot {
    const snapshot = this.snapshot();
    return {
      tools: snapshot.toolLoads,
      skills: snapshot.skillLoads,
      mcps: snapshot.mcpLoads.map(load => ({
        name: input?.mcpApprovalName === 'serverName'
          ? load.serverName ?? load.name
          : load.name,
        status: load.requiresApproval ? 'requires_approval' : load.status,
      })),
      assistantHooks: snapshot.assistantHookLoads,
      runtimePolicyHooks: snapshot.runtimePolicyHookLoads,
    };
  }

  capabilityAccess(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): ToolCapabilityAccess {
    return this.capabilityManifest(input).access();
  }

  capabilityManifest(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): ToolCapabilityManifest {
    return ToolCapabilitySet.fromSnapshot(this.capabilitySetSnapshot({
      mcpApprovalName: input?.mcpApprovalName,
    })).manifest(input);
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return this.capabilityManifest().selectedCapabilities();
  }

  blockedToolCapabilities(): readonly string[] {
    return this.capabilityManifest().blockedToolCapabilities();
  }

  requiredApprovals(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): readonly string[] {
    return this.capabilityManifest(input).requiredApprovals();
  }

  snapshot(): ToolCapabilityProvisioningPlan {
    return cloneProvisioningPlan(this.value);
  }
}

export class ToolCapabilityLoadMaterial {
  private readonly outcome: ToolCapabilityProvisioningOutcome;

  private constructor(plan: ToolCapabilityProvisioningPlan) {
    this.outcome = ToolCapabilityProvisioningOutcome.from(plan);
  }

  static fromLoads(loads: ToolCapabilityProvisioningPlan): ToolCapabilityLoadMaterial {
    return new ToolCapabilityLoadMaterial(loads);
  }

  capabilityAccess(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): ToolCapabilityAccess {
    return this.outcome.capabilityAccess(input);
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return this.outcome.selectedCapabilities();
  }

  requiredApprovals(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
    readonly mcpApprovalName?: 'name' | 'serverName';
  }): readonly string[] {
    return this.outcome.requiredApprovals(input);
  }

  snapshot(): ToolCapabilityProvisioningPlan {
    return this.outcome.snapshot();
  }
}

const sourceFor = (
  agentSource: ToolCapabilityProvisioningSource | undefined,
): ToolCapabilityProvisioningSource => agentSource ?? 'team-settings';

const allowsWebSearch = (toolPolicy: NativeToolCapabilityPolicy): boolean =>
  toolPolicy.webSearch === 'allowed';

const allowsBrowserFetch = (toolPolicy: NativeToolCapabilityPolicy): boolean =>
  toolPolicy.browserFetch === 'allowed';

const toolPolicyUsesNetworkContext = (toolPolicy: NativeToolCapabilityPolicy): boolean =>
  allowsWebSearch(toolPolicy) || allowsBrowserFetch(toolPolicy);

const exposesWorkspaceEditTool = (toolPolicy: NativeToolCapabilityPolicy): boolean =>
  toolPolicy.workspaceEdit !== 'disabled';

const workspaceEditToolStatus = (
  toolPolicy: NativeToolCapabilityPolicy,
): ToolCapabilityProvisioningToolLoad['status'] =>
  toolPolicy.workspaceEdit === 'proposalOnly' ? 'requires_approval' : 'selected';

const isScriptAssistantHook = (
  hook: ToolCapabilityProvisioningAssistantHookRef,
): boolean => hook.loadMode === 'script';

const assistantHookLoadMode = (
  hook: ToolCapabilityProvisioningAssistantHookRef,
): ToolCapabilityProvisioningAssistantHookLoad['loadMode'] =>
  isScriptAssistantHook(hook) ? 'descriptor' : hook.loadMode ?? 'descriptor';

const cloneUnknown = <T>(value: T): T => {
  if (value === undefined || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item)) as T;
  }
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneUnknown(item)]),
    ) as T;
  }
  return value;
};

const cloneMcpCapabilitySnapshot = (
  snapshot: ToolCapabilityProvisioningMcpCapabilitySnapshot | undefined,
): ToolCapabilityProvisioningMcpCapabilitySnapshot | undefined => {
  if (!snapshot) return undefined;
  return {
    ...snapshot,
    tools: [...snapshot.tools],
    resources: [...snapshot.resources],
    prompts: [...snapshot.prompts],
  };
};

const cloneToolLoad = (
  load: ToolCapabilityProvisioningToolLoad,
): ToolCapabilityProvisioningToolLoad => ({ ...load });

const cloneSkillLoad = (
  load: ToolCapabilityProvisioningSkillLoad,
): ToolCapabilityProvisioningSkillLoad => ({
  ...load,
  policyOverlay: cloneUnknown(load.policyOverlay),
});

const cloneSkillRef = (
  ref: ToolCapabilityProvisioningSkillRef,
): ToolCapabilityProvisioningSkillRef => ({
  ...ref,
  policyOverlay: cloneUnknown(ref.policyOverlay),
});

const cloneMcpLoad = (
  load: ToolCapabilityProvisioningMcpLoad,
): ToolCapabilityProvisioningMcpLoad => ({
  ...load,
  capabilitySnapshot: cloneMcpCapabilitySnapshot(load.capabilitySnapshot),
});

const cloneMcpRef = (
  ref: ToolCapabilityProvisioningMcpRef,
): ToolCapabilityProvisioningMcpRef => ({
  ...ref,
  capabilitySnapshot: cloneMcpCapabilitySnapshot(ref.capabilitySnapshot),
});

const cloneAssistantHookLoad = (
  load: ToolCapabilityProvisioningAssistantHookLoad,
): ToolCapabilityProvisioningAssistantHookLoad => ({
  ...load,
  policyOverlay: cloneUnknown(load.policyOverlay),
});

const cloneAssistantHookRef = (
  ref: ToolCapabilityProvisioningAssistantHookRef,
): ToolCapabilityProvisioningAssistantHookRef => ({
  ...ref,
  policyOverlay: cloneUnknown(ref.policyOverlay),
});

const cloneRuntimePolicyHookLoad = (
  load: ToolCapabilityProvisioningRuntimePolicyHookLoad,
): ToolCapabilityProvisioningRuntimePolicyHookLoad => ({ ...load });

const cloneProvisioningPlan = (
  plan: ToolCapabilityProvisioningPlan,
): ToolCapabilityProvisioningPlan => ({
  toolLoads: plan.toolLoads.map(cloneToolLoad),
  skillLoads: plan.skillLoads.map(cloneSkillLoad),
  mcpLoads: plan.mcpLoads.map(cloneMcpLoad),
  assistantHookLoads: plan.assistantHookLoads.map(cloneAssistantHookLoad),
  runtimePolicyHookLoads: plan.runtimePolicyHookLoads.map(cloneRuntimePolicyHookLoad),
});

const skillRefsFromAgent = (
  agent: ToolCapabilityProvisioningAgent,
): readonly ToolCapabilityProvisioningSkillRef[] => {
  if (agent.skillRefs?.length) {
    return agent.skillRefs.map(cloneSkillRef);
  }
  return (agent.skills ?? []).map(name => ({ name }));
};

const mcpRefsFromAgent = (
  agent: ToolCapabilityProvisioningAgent,
): readonly ToolCapabilityProvisioningMcpRef[] => {
  if (agent.mcpRefs?.length) {
    return agent.mcpRefs.map(cloneMcpRef);
  }
  return (agent.mcps ?? []).map(name => ({ name }));
};

const assistantHookRefsFromAgent = (
  agent: ToolCapabilityProvisioningAgent,
): readonly ToolCapabilityProvisioningAssistantHookRef[] => {
  if (agent.assistantHookRefs?.length) {
    return agent.assistantHookRefs.map(cloneAssistantHookRef);
  }
  return (agent.assistantHooks ?? []).map(name => ({ name }));
};

export class ToolCapabilityProvisioning {
  constructor(private readonly descriptorPinPolicy: McpDescriptorPinApproval) {}

  provision(input: ToolCapabilityProvisioningInput): ToolCapabilityProvisioningOutcome {
    return ToolCapabilityProvisioningOutcome.from({
      toolLoads: this.toolLoads(input.toolPolicy),
      skillLoads: this.skillLoads(input.agent, input.agentSource),
      mcpLoads: this.mcpLoads(input.agent, input.agentSource),
      assistantHookLoads: this.assistantHookLoads(input.agent, input.agentSource),
      runtimePolicyHookLoads: this.runtimePolicyHookLoads(input),
    });
  }

  plan(input: ToolCapabilityProvisioningInput): ToolCapabilityProvisioningPlan {
    return this.provision(input).snapshot();
  }

  selectedCapabilities(plan: ToolCapabilityProvisioningPlan): SelectedToolCapabilities {
    return ToolCapabilityProvisioningOutcome.from(plan).selectedCapabilities();
  }

  capabilitySetSnapshot(plan: ToolCapabilityProvisioningPlan): ToolCapabilitySetSnapshot {
    return ToolCapabilityProvisioningOutcome.from(plan).capabilitySetSnapshot();
  }

  private toolLoads(toolPolicy: NativeToolCapabilityPolicy): ToolCapabilityProvisioningToolLoad[] {
    return [...ToolCapabilityNativeToolLoadSet.fromPolicy(toolPolicy).loads()];
  }

  private skillLoads(
    agent: ToolCapabilityProvisioningAgent | undefined,
    agentSource: ToolCapabilityProvisioningSource | undefined,
  ): ToolCapabilityProvisioningSkillLoad[] {
    return ToolCapabilityAgentReferenceSet.fromAgent(agent).skillRefs().map((skill, index) => ({
      id: `skill-${index}-${skill.name}`,
      name: skill.name,
      source: sourceFor(agentSource),
      reason: '선택된 agent 설정에 연결된 skill package ref입니다.',
      status: 'selected',
      loadMode: skill.loadMode ?? 'descriptor',
      packageRef: skill.packageRef,
      descriptorPath: skill.descriptorPath,
      description: skill.description,
      policyOverlay: cloneUnknown(skill.policyOverlay),
    }));
  }

  private mcpLoads(
    agent: ToolCapabilityProvisioningAgent | undefined,
    agentSource: ToolCapabilityProvisioningSource | undefined,
  ): ToolCapabilityProvisioningMcpLoad[] {
    return ToolCapabilityAgentReferenceSet.fromAgent(agent).mcpRefs().map((mcp, index) => {
      const descriptorPinDecision = this.descriptorPinDecision(mcp);
      return {
        id: `mcp-${index}-${mcp.name}`,
        name: mcp.name,
        source: sourceFor(agentSource),
        reason: descriptorPinDecision.reason(),
        status: descriptorPinDecision.requiresApproval() ? 'requires_approval' : 'selected',
        transport: mcp.transport ?? 'stdio',
        command: mcp.command,
        serverName: mcp.serverName ?? mcp.name,
        capabilitySnapshot: cloneMcpCapabilitySnapshot(mcp.capabilitySnapshot),
        description: mcp.description,
        requiresApproval: descriptorPinDecision.requiresApproval(),
      };
    });
  }

  private descriptorPinDecision(mcp: ToolCapabilityProvisioningMcpRef): McpDescriptorPinDecision {
    return this.descriptorPinPolicy.decision?.(mcp) ?? McpDescriptorPinDecision.from({
      changedPins: this.descriptorPinPolicy.changedPins(mcp),
      requiresApproval: this.descriptorPinPolicy.requiresApproval(mcp),
    });
  }

  private assistantHookLoads(
    agent: ToolCapabilityProvisioningAgent | undefined,
    agentSource: ToolCapabilityProvisioningSource | undefined,
  ): ToolCapabilityProvisioningAssistantHookLoad[] {
    return ToolCapabilityAgentReferenceSet.fromAgent(agent).assistantHookRefs().map((hook, index) => ({
      id: `assistant-hook-${index}-${hook.name}`,
      name: hook.name,
      source: sourceFor(agentSource),
      reason: isScriptAssistantHook(hook)
        ? '사용자 작업 보조 hook script ref입니다. 기본 실행하지 않고 descriptor 후보로만 표시하며 실행 전 approval이 필요합니다.'
        : '선택된 agent artifact에 연결된 사용자 작업 보조 hook ref입니다. runtime guardrail로 실행하지 않습니다.',
      status: isScriptAssistantHook(hook) ? 'requires_approval' : 'selected',
      trigger: hook.trigger ?? 'workflow_event',
      loadMode: assistantHookLoadMode(hook),
      path: hook.path,
      description: hook.description,
      policyOverlay: cloneUnknown(hook.policyOverlay),
    }));
  }

  private runtimePolicyHookLoads(
    input: ToolCapabilityProvisioningInput,
  ): ToolCapabilityProvisioningRuntimePolicyHookLoad[] {
    const requirement = ToolCapabilityRuntimePolicyHookRequirement.from(input);
    return [...ToolCapabilityRuntimePolicyHookLoadSet.fromRequirement(requirement).loads()];
  }
}

const webFetchToolLoad = (): ToolCapabilityProvisioningToolLoad => ({
  id: 'tool-web-fetch',
  name: 'web.fetch',
  capability: 'web.fetch',
  source: 'runtime-builtin',
  reason: 'public URL context가 필요할 때 사용할 수 있는 runtime tool입니다.',
  status: 'selected',
});

const browserFetchToolLoad = (): ToolCapabilityProvisioningToolLoad => ({
  id: 'tool-browser-fetch',
  name: 'browser.fetch',
  capability: 'browser.fetch',
  source: 'runtime-builtin',
  reason: '동적 페이지 확인이 필요할 때 사용할 수 있는 runtime tool입니다.',
  status: 'selected',
});

const workspaceEditToolLoad = (
  toolPolicy: NativeToolCapabilityPolicy,
): ToolCapabilityProvisioningToolLoad => ({
  id: 'tool-workspace-edit',
  name: 'workspace.edit',
  capability: 'workspace.edit',
  source: 'runtime-builtin',
  reason: 'workspace edit plan 승인 이후 파일 변경을 적용할 수 있습니다.',
  status: workspaceEditToolStatus(toolPolicy),
});

const workspaceRootValidationHookLoad = (): ToolCapabilityProvisioningRuntimePolicyHookLoad => ({
  id: 'hook-before-context-assembly',
  name: 'validateWorkspaceRoot',
  source: 'runtime-builtin',
  event: 'before_context_assembly',
  reason: 'context assembly 전에 workspace root와 요청 위험도를 점검합니다.',
  status: 'selected',
});

const handoffPackageValidationHookLoad = (): ToolCapabilityProvisioningRuntimePolicyHookLoad => ({
  id: 'hook-before-subagent-start',
  name: 'validateHandoffPackage',
  source: 'runtime-builtin',
  event: 'before_subagent_start',
  reason: 'subagent 시작 전 handoff package가 비어 있지 않은지 확인합니다.',
  status: 'selected',
});

const toolGuardHookLoads = (): readonly ToolCapabilityProvisioningRuntimePolicyHookLoad[] => [
  {
    id: 'hook-before-tool-use',
    name: 'validateToolInput',
    source: 'runtime-builtin',
    event: 'before_tool_use',
    reason: 'tool/MCP 호출 전에 URL, path, shell 성격의 입력을 검증합니다.',
    status: 'selected',
  },
  {
    id: 'hook-after-tool-result',
    name: 'validateToolResult',
    source: 'runtime-builtin',
    event: 'after_tool_result',
    reason: 'tool 결과가 context로 들어가기 전 injection/secret/size를 점검합니다.',
    status: 'selected',
  },
];

const workspaceEditApprovalHookLoad = (): ToolCapabilityProvisioningRuntimePolicyHookLoad => ({
  id: 'hook-before-workspace-edit',
  name: 'validateWorkspaceEditApproval',
  source: 'runtime-builtin',
  event: 'before_workspace_edit',
  reason: 'workspace edit 적용 전 approval과 대상 경로를 검증합니다.',
  status: 'selected',
});

const outputContractValidationHookLoad = (): ToolCapabilityProvisioningRuntimePolicyHookLoad => ({
  id: 'hook-before-response-commit',
  name: 'validateOutputContract',
  source: 'runtime-builtin',
  event: 'before_response_commit',
  reason: '최종 응답이 route별 output contract를 만족하는지 점검합니다.',
  status: 'selected',
});
