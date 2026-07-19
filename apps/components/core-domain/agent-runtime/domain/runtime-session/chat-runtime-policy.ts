import {
  RuntimeAgentProfileSummary,
} from './runtime-agent-profile.js';

export type WorkflowAIToolExecutionProfile = 'strict' | 'guided' | 'loosePersonal';
export type WorkflowAIReasoningEffort = 'low' | 'medium' | 'high';

export interface WorkflowAIToolPolicy {
  readonly executionProfile?: WorkflowAIToolExecutionProfile;
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
  readonly fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
  readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
  readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  readonly providerNativeTools?: 'disabled' | 'allowed';
  readonly approvedRoots?: readonly string[];
  readonly blockedPatterns?: readonly string[];
}

export interface AgentRuntimeProfileRef {
  readonly activeTeamId?: string;
  readonly activeProjectId?: string;
  readonly assignedWorkAreaIds: readonly string[];
  readonly overrides: readonly unknown[];
  readonly modelConnections: readonly { readonly authenticated?: boolean }[];
}

export type ChatRuntimeRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type ChatRuntimeRouteOutputContract = {
  readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
  readonly schemaName?: string;
  readonly requiresVerification: boolean;
};

export interface ChatRuntimeRouteRequirementSnapshot {
  readonly route: ChatRuntimeRoute;
  readonly requiresWorkspaceRoot: boolean;
  readonly requiresWorkspaceEditApprovalHook: boolean;
  readonly producesWorkspaceEditPlan: boolean;
  readonly requiredCapabilities: readonly string[];
}

export class ChatRuntimeRouteRequirement {
  private constructor(private readonly value: ChatRuntimeRouteRequirementSnapshot) {}

  static from(input: ChatRuntimeRouteRequirementSnapshot): ChatRuntimeRouteRequirement {
    return new ChatRuntimeRouteRequirement({
      route: input.route,
      requiresWorkspaceRoot: input.requiresWorkspaceRoot,
      requiresWorkspaceEditApprovalHook: input.requiresWorkspaceEditApprovalHook,
      producesWorkspaceEditPlan: input.producesWorkspaceEditPlan,
      requiredCapabilities: [...input.requiredCapabilities],
    });
  }

  requiresWorkspaceRoot(): boolean {
    return this.value.requiresWorkspaceRoot;
  }

  requiresWorkspaceEditApprovalHook(): boolean {
    return this.value.requiresWorkspaceEditApprovalHook;
  }

  producesWorkspaceEditPlan(): boolean {
    return this.value.producesWorkspaceEditPlan;
  }

  requiredCapabilities(): readonly string[] {
    return [...this.value.requiredCapabilities];
  }

  snapshot(): ChatRuntimeRouteRequirementSnapshot {
    return {
      ...this.value,
      requiredCapabilities: [...this.value.requiredCapabilities],
    };
  }
}

export abstract class ChatRuntimeRouteModel {
  protected constructor(readonly route: ChatRuntimeRoute) {}

  abstract requestedWorkAreas(content: string): readonly string[];
  abstract outputContract(): ChatRuntimeRouteOutputContract;

  requirement(): ChatRuntimeRouteRequirement {
    return ChatRuntimeRouteRequirement.from({
      route: this.route,
      requiresWorkspaceRoot: false,
      requiresWorkspaceEditApprovalHook: false,
      producesWorkspaceEditPlan: false,
      requiredCapabilities: [],
    });
  }

  requiresWorkspaceRoot(): boolean {
    return this.requirement().requiresWorkspaceRoot();
  }

  requiresWorkspaceEditApprovalHook(): boolean {
    return this.requirement().requiresWorkspaceEditApprovalHook();
  }

  producesWorkspaceEditPlan(): boolean {
    return this.requirement().producesWorkspaceEditPlan();
  }

  contributesRequiredCapability(capabilities: Set<string>): void {
    for (const capability of this.requirement().requiredCapabilities()) {
      capabilities.add(capability);
    }
  }
}

export class StatusQueryRuntimeRoute extends ChatRuntimeRouteModel {
  constructor() {
    super('status_query');
  }

  requestedWorkAreas(): readonly string[] {
    return ['plan'];
  }

  outputContract(): ChatRuntimeRouteOutputContract {
    return { kind: 'text', requiresVerification: false };
  }
}

export class WorkspaceEditPlanRuntimeRoute extends ChatRuntimeRouteModel {
  constructor() {
    super('workspace_edit_plan');
  }

  requestedWorkAreas(): readonly string[] {
    return ['front', 'back'];
  }

  outputContract(): ChatRuntimeRouteOutputContract {
    return { kind: 'workspace_edit_plan', schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA', requiresVerification: true };
  }

  requirement(): ChatRuntimeRouteRequirement {
    return ChatRuntimeRouteRequirement.from({
      route: this.route,
      requiresWorkspaceRoot: true,
      requiresWorkspaceEditApprovalHook: true,
      producesWorkspaceEditPlan: true,
      requiredCapabilities: ['workspace.edit.proposal', 'implementation.plan'],
    });
  }
}

export class ModelResponseRuntimeRoute extends ChatRuntimeRouteModel {
  constructor() {
    super('model_response');
  }

  requestedWorkAreas(): readonly string[] {
    return [];
  }

  outputContract(): ChatRuntimeRouteOutputContract {
    return { kind: 'text', requiresVerification: true };
  }
}

export function chatRuntimeRouteOf(route: ChatRuntimeRoute): ChatRuntimeRouteModel {
  switch (route) {
    case 'status_query':
      return new StatusQueryRuntimeRoute();
    case 'workspace_edit_plan':
      return new WorkspaceEditPlanRuntimeRoute();
    case 'model_response':
    case 'context_request':
    case 'approval_flow':
    case 'agent_configuration':
    case 'workflow_management':
    case 'failure_recovery':
      return new ModelResponseRuntimeRoute();
  }
}

export type ChatRuntimeAgentEntry = {
  readonly agent: {
    readonly id: string;
    readonly name?: string;
    readonly scope: readonly string[];
  };
};

export type ChatRuntimeWorkflowDeclaration = {
  readonly id: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly spec?: {
    readonly autoRoute?: boolean;
    readonly trigger?: string;
  };
};

export type ChatRuntimeTeamSettings = {
  readonly entries: readonly ChatRuntimeAgentEntry[];
  readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
};

export type ChatRuntimeAgentClaim<TAgentEntry extends ChatRuntimeAgentEntry = ChatRuntimeAgentEntry> = {
  readonly agent?: TAgentEntry;
  readonly workAreaIds: readonly string[];
  readonly flowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly reason: string;
};

export const DYNAMIC_CHAT_RUNTIME_FLOW_ID = 'orchestrator-dynamic';

export const DEFAULT_CHAT_RUNTIME_TOOL_POLICY: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

export class ChatRuntimeApprovedRoots {
  private constructor(private readonly values: readonly string[]) {}

  static from(...roots: Array<string | undefined>): ChatRuntimeApprovedRoots {
    return new ChatRuntimeApprovedRoots([
      ...new Set(roots.map(root => root?.trim()).filter((root): root is string => Boolean(root))),
    ]);
  }

  roots(): readonly string[] {
    return [...this.values];
  }
}

export class ModelProviderAuthenticationAliases {
  private constructor(private readonly aliasValues: readonly string[]) {}

  static forProvider(providerId: string | undefined): ModelProviderAuthenticationAliases {
    if (!providerId) return new ModelProviderAuthenticationAliases([]);
    if (providerId === 'claude') return new ModelProviderAuthenticationAliases(['claude', 'anthropic']);
    if (providerId === 'codex') return new ModelProviderAuthenticationAliases(['codex', 'openai']);
    if (providerId === 'ollama') return new ModelProviderAuthenticationAliases(['ollama', 'ollama-local']);
    return new ModelProviderAuthenticationAliases([providerId]);
  }

  aliases(): readonly string[] {
    return [...this.aliasValues];
  }

  includes(providerId: string): boolean {
    return this.aliasValues.includes(providerId);
  }
}

export function authAliasesForModelProvider(providerId: string | undefined): readonly string[] {
  return ModelProviderAuthenticationAliases.forProvider(providerId).aliases();
}

export function resolveChatRuntimeToolPolicy(
  base: WorkflowAIToolPolicy | undefined,
  workspacePath: string | undefined,
): WorkflowAIToolPolicy {
  const approvedRoots = ChatRuntimeApprovedRoots.from(
    ...(base?.approvedRoots ?? []),
    workspacePath,
  ).roots();
  return {
    ...DEFAULT_CHAT_RUNTIME_TOOL_POLICY,
    ...base,
    webSearch: 'allowed',
    browserFetch: 'allowed',
    approvedRoots,
    providerNativeTools: 'disabled',
  };
}

export function inferRequestedWorkAreas(route: ChatRuntimeRoute, content: string): string[] {
  return [...new Set(chatRuntimeRouteOf(route).requestedWorkAreas(content))];
}

export class ChatRuntimeWorkAreaAssignment {
  private constructor(private readonly value: {
    readonly requested: readonly string[];
    readonly assigned: readonly string[];
  }) {}

  static from(input: {
    readonly requested: readonly string[];
    readonly assigned?: readonly string[];
  }): ChatRuntimeWorkAreaAssignment {
    return new ChatRuntimeWorkAreaAssignment({
      requested: [...input.requested],
      assigned: [...(input.assigned ?? [])],
    });
  }

  effectiveWorkAreas(): readonly string[] {
    const selected = this.assigned.length > 0
      ? this.requested.filter(area => this.assigned.includes(area))
      : this.requested;

    return selected.length > 0 ? selected : this.requested;
  }

  private get requested(): readonly string[] {
    return this.value.requested;
  }

  private get assigned(): readonly string[] {
    return this.value.assigned;
  }
}

export class ChatRuntimeAgentScopeCoverage {
  private constructor(private readonly scopeValue: readonly string[]) {}

  static from(entry: ChatRuntimeAgentEntry): ChatRuntimeAgentScopeCoverage {
    return new ChatRuntimeAgentScopeCoverage([...entry.agent.scope]);
  }

  matches(workAreaIds: readonly string[]): boolean {
    if (workAreaIds.length === 0) return true;
    return this.scopeValue.some(scope => workAreaIds.includes(scope));
  }

  hasAssignedCoverage(assignedWorkAreaIds: readonly string[]): boolean {
    return this.scopeValue.some(scope => assignedWorkAreaIds.includes(scope));
  }
}

export class ChatRuntimeWorkflowFlowSelection {
  private constructor(private readonly value: {
    readonly declarationFlowIds: readonly string[];
  }) {}

  static from(input: {
    readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
    readonly claimedAgentId?: string;
  }): ChatRuntimeWorkflowFlowSelection {
    const enabled = input.declarations.filter(declaration => declaration.spec?.autoRoute !== false);
    const claimed = input.claimedAgentId
      ? enabled.filter(declaration => (
        declaration.fromAgentId === input.claimedAgentId ||
        declaration.toAgentId === input.claimedAgentId
      ))
      : [];

    return new ChatRuntimeWorkflowFlowSelection({
      declarationFlowIds: [...new Set(claimed.map(declaration => declaration.id))],
    });
  }

  declarationFlowIds(): readonly string[] {
    return [...this.value.declarationFlowIds];
  }

  runtimeFlowIds(): readonly string[] {
    return [...new Set([DYNAMIC_CHAT_RUNTIME_FLOW_ID, ...this.value.declarationFlowIds])];
  }

  primaryFlowId(): string {
    return this.value.declarationFlowIds[0] ?? DYNAMIC_CHAT_RUNTIME_FLOW_ID;
  }
}

function agentMatchesWorkArea(entry: ChatRuntimeAgentEntry, workAreaIds: readonly string[]): boolean {
  return ChatRuntimeAgentScopeCoverage.from(entry).matches(workAreaIds);
}

function selectClaimedAgent<TAgentEntry extends ChatRuntimeAgentEntry>(
  entries: readonly TAgentEntry[],
  workAreaIds: readonly string[],
  profile: AgentRuntimeProfileRef | undefined,
): TAgentEntry | undefined {
  if (entries.length === 0) return undefined;
  const assigned = profile?.assignedWorkAreaIds ?? [];
  const candidates = entries.filter(entry => agentMatchesWorkArea(entry, workAreaIds));
  return candidates.find(entry => (
    ChatRuntimeAgentScopeCoverage.from(entry).hasAssignedCoverage(assigned)
  ))
    ?? candidates[0]
    ?? entries[0];
}

export function selectRuntimeAgentClaim<TAgentEntry extends ChatRuntimeAgentEntry>(
  route: ChatRuntimeRoute,
  content: string,
  settings: {
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
  },
  profile: AgentRuntimeProfileRef | undefined,
): ChatRuntimeAgentClaim<TAgentEntry> {
  const requested = inferRequestedWorkAreas(route, content);
  const assigned = profile?.assignedWorkAreaIds ?? [];
  const effectiveAreas = ChatRuntimeWorkAreaAssignment.from({
    requested,
    assigned,
  }).effectiveWorkAreas();
  const agent = selectClaimedAgent(settings.entries, effectiveAreas, profile);
  const flowSelection = ChatRuntimeWorkflowFlowSelection.from({
    declarations: settings.declarations,
    claimedAgentId: agent?.agent.id,
  });
  const flowIds = flowSelection.runtimeFlowIds();
  const primaryFlowId = flowSelection.primaryFlowId();
  const reason = agent
    ? `${agent.agent.name ?? agent.agent.id}가 ${effectiveAreas.length ? effectiveAreas.join(', ') : '일반'} 범주를 담당합니다.`
    : '설정된 팀 agent가 없어 Dynamic Agent로 처리합니다.';
  return { agent, workAreaIds: effectiveAreas, flowIds, primaryFlowId, reason };
}

export function summarizeAgentRuntimeProfile(profile: AgentRuntimeProfileRef | undefined): string {
  return RuntimeAgentProfileSummary.from(profile).runtimeProfileLoadedText();
}
