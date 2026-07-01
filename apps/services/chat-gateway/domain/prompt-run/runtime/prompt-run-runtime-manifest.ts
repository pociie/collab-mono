import type {
  PromptRunContextRef,
} from '../context/prompt-run-context-ref.js';

export type RuntimeManifestLoadedContextKind =
  | PromptRunContextRef['kind']
  | 'workspace_root'
  | 'agent_instruction'
  | 'session_recall';

export interface RuntimeManifestLoadedContext {
  kind: RuntimeManifestLoadedContextKind;
  label: string;
  path?: string;
  excerpt?: string;
}

export interface RuntimeManifestSnapshot {
  id: string;
  runId: string;
  providerId?: string;
  model?: string;
  workspacePath?: string;
  instructions?: string;
  toolPolicy?: string;
  skills: Array<{
    name: string;
    source: string;
    path?: string;
    packageRef?: string;
    descriptorPath?: string;
    description?: string;
    loadMode?: string;
  }>;
  mcps: Array<{
    name: string;
    transport?: string;
    command?: string;
    description?: string;
    capabilitySnapshot?: {
      tools: readonly string[];
      resources: readonly string[];
      prompts: readonly string[];
      requiresConsent?: boolean;
      descriptorHash?: string;
      approvedDescriptorHash?: string;
      source?: string;
      approvedSource?: string;
      version?: string;
      approvedVersion?: string;
    };
  }>;
  assistantHooks?: Array<{
    name: string;
    source: string;
    path?: string;
    description?: string;
    trigger?: string;
    loadMode?: string;
  }>;
  initScripts: string[];
  loadedContext?: RuntimeManifestLoadedContext[];
  handoff?: {
    flowId: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    context?: string;
    policy?: {
      maxSessionWait?: string;
      maxCoordination?: number;
    };
    confidencePolicy?: {
      threshold: number;
      spawnBudgetHint: number;
      lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
    };
  };
  handoffPackage?: {
    id: string;
    workflowDeclarationId: string;
    continuationStateId?: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    reviewGate?: string;
    conflictRule?: string;
    contextStrategy?: string;
    status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
    task: {
      requestRefId: string;
      route: string;
      instruction: string;
      outputKind: 'text' | 'structured' | 'workspace_edit_plan';
      schemaName?: string;
    };
    initialContextRefs: readonly {
      id: string;
      kind: string;
      label: string;
      path?: string;
      digest?: string;
      range?: { startLine: number; endLine: number; truncated?: boolean };
      required: boolean;
      source: string;
    }[];
    artifactRefs: readonly {
      kind: 'file_digest' | 'workspace_edit_plan' | 'tool_result' | 'session_recall' | 'mission_doc' | 'agent_instruction';
      refId: string;
      label: string;
      digest?: string;
      range?: { startLine: number; endLine: number; truncated?: boolean };
      required: boolean;
    }[];
    context?: {
      initial: readonly unknown[];
      private: readonly unknown[];
      reusable: readonly unknown[];
      synthesisOnly: readonly unknown[];
      neverPropagate: readonly unknown[];
    };
    diagnosis?: {
      currentUnderstanding?: string;
      rejectedApproaches: readonly string[];
      contextMines: readonly string[];
    };
    selectedCapabilities: {
      skills: readonly string[];
      mcps: readonly string[];
      assistantHooks: readonly string[];
      runtimePolicyHooks: readonly string[];
      tools: readonly string[];
    };
    summary: {
      status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
      files: readonly string[];
      decisions: readonly string[];
      blockers: readonly string[];
      next: readonly string[];
    };
    budget: {
      expectedUsage?: Readonly<Record<string, number>>;
      compactAtRatio: number;
    };
    neverPropagate: readonly string[];
    revision?: unknown;
    reloadPlan?: {
      requestIds: readonly string[];
      includeRefIds: readonly string[];
      excludeRefIds: readonly string[];
      requiredContextKinds: readonly string[];
      requiresOperatorReview: boolean;
    };
  };
  agentProfile?: {
    activeTeamId: string;
    activeProjectId: string;
    assignedWorkAreaIds: string[];
    overrideCount: number;
    authenticatedModelCount: number;
  };
  assembly?: {
    planId: string;
    artifactSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
    selectedSkillNames: readonly string[];
    selectedMcpNames: readonly string[];
    selectedAssistantHookNames: readonly string[];
    selectedRuntimePolicyHookNames: readonly string[];
    handoffPackageId?: string;
    handoffStatus?: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
    blockedToolCapabilities: readonly string[];
    requiredApprovals: readonly string[];
  };
}
