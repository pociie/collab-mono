export interface PromptRunDynamicWorkflowContextSeed {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
  readonly required?: boolean;
}

export type PromptRunDynamicWorkflowContextRef =
  | {
      readonly kind: 'chat_message';
      readonly id: string;
      readonly label: string;
      readonly excerpt: string;
      readonly content: string;
    }
  | {
      readonly kind: 'workspace_file';
      readonly path: string;
      readonly name: string;
      readonly content?: string;
    }
  | {
      readonly kind: 'workspace_directory';
      readonly path: string;
      readonly name: string;
    }
  | {
      readonly kind: 'mission_doc';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly body?: string;
    }
  | {
      readonly kind: 'git_diff';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly summary?: string;
    }
  | {
      readonly kind: 'orchestrator_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly finalAnswer?: string;
    }
  | {
      readonly kind: 'sub_agent_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly instruction?: string;
      readonly outputContent?: string;
    };

export interface PromptRunDynamicWorkflowPrimaryRun {
  readonly id: string;
  readonly label: string;
  readonly instruction: string;
  readonly output?: {
    readonly summary: string;
    readonly content?: string;
    readonly data?: unknown;
  };
}

export interface PromptRunDynamicWorkflowPrimaryRunSummary {
  readonly runId: string;
  readonly label: string;
  readonly instruction: string;
  readonly outputSummary?: string;
  readonly outputContent?: string;
}

export interface PromptRunDynamicWorkflowHandoffPackage {
  readonly id: string;
  readonly status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
  readonly selectedCapabilities: {
    readonly skills: readonly string[];
    readonly mcps: readonly string[];
    readonly assistantHooks: readonly string[];
    readonly runtimePolicyHooks: readonly string[];
  };
}

export interface PromptRunDynamicWorkflowHandoff<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  readonly incomingEdges: readonly {
    readonly fromNodeId?: string;
    readonly toNodeId?: string;
    readonly handoffStrategy?: string;
  }[];
  readonly package: THandoffPackage;
}

export interface PromptRunDynamicWorkflowCompanionRunPlan<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly dynamicAgent?: unknown;
  readonly handoff: PromptRunDynamicWorkflowHandoff<THandoffPackage>;
  readonly contextAssembly: {
    readonly requiredContextKinds: readonly string[];
    readonly contextCount: number;
  };
  readonly preparedOutput: {
    readonly summary: string;
    readonly content: string;
    readonly data: unknown;
  };
}

export interface PromptRunDynamicWorkflowPreparation<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly materializedWorkflowId: string;
  readonly companionRunPlans: readonly PromptRunDynamicWorkflowCompanionRunPlan<THandoffPackage>[];
}

export type PromptRunDynamicWorkflowPreparationStatus = 'prepared' | 'skipped' | string;

export interface PromptRunDynamicWorkflowPreparationAttempt<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> extends PromptRunDynamicWorkflowPreparation<THandoffPackage> {
  readonly status: PromptRunDynamicWorkflowPreparationStatus;
}

export interface PromptRunDynamicWorkflowRunTrace {
  readonly runKind: 'orchestrator' | 'sub_agent';
  readonly type: 'handoff' | 'context_assembly' | 'output_created' | 'dynamic_workflow_plan';
  readonly status: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface PromptRunDynamicWorkflowManifest<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  readonly providerId?: string;
  readonly model?: string;
  readonly skills: Array<{
    name: string;
    source: string;
    path?: string;
    packageRef?: string;
    descriptorPath?: string;
    description?: string;
    loadMode?: string;
  }>;
  readonly mcps: Array<{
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
  readonly assistantHooks: Array<{
    name: string;
    source: string;
    path?: string;
    description?: string;
    trigger?: string;
    loadMode?: string;
  }>;
  readonly initScripts: string[];
  readonly handoffPackage: THandoffPackage;
  readonly assembly: {
    readonly planId: string;
    readonly handoffPackageId: string;
    readonly handoffStatus: PromptRunDynamicWorkflowHandoffPackage['status'];
    readonly selectedSkillNames: readonly string[];
    readonly selectedMcpNames: readonly string[];
    readonly selectedAssistantHookNames: readonly string[];
    readonly selectedRuntimePolicyHookNames: readonly string[];
    readonly blockedToolCapabilities: readonly string[];
    readonly requiredApprovals: readonly string[];
  };
}

export interface PromptRunDynamicWorkflowCompanionContractSnapshot<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly contextRefs: readonly PromptRunDynamicWorkflowContextRef[];
  readonly manifest: PromptRunDynamicWorkflowManifest<THandoffPackage>;
  readonly handoffTrace: PromptRunDynamicWorkflowRunTrace;
  readonly contextAssemblyTrace: PromptRunDynamicWorkflowRunTrace;
  readonly outputPatch: {
    readonly status: 'completed';
    readonly output: {
      readonly kind: 'text';
      readonly summary: string;
      readonly content: string;
      readonly data: unknown;
    };
  };
  readonly outputTrace: PromptRunDynamicWorkflowRunTrace;
}

export interface PromptRunDynamicWorkflowCompanionRunDraft {
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly contextRefs: readonly PromptRunDynamicWorkflowContextRef[];
}

export interface PromptRunDynamicWorkflowCompanionManifestSnapshot<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> extends PromptRunDynamicWorkflowManifest<THandoffPackage> {
  readonly id: string;
  readonly runId: string;
}

export type PromptRunDynamicWorkflowCompanionOutputPatch<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> = PromptRunDynamicWorkflowCompanionContractSnapshot<THandoffPackage>['outputPatch'] & {
  readonly completedAt: number;
  readonly manifestSnapshotId: string;
};

export interface PromptRunDynamicWorkflowAssignedRunTrace extends PromptRunDynamicWorkflowRunTrace {
  readonly runId: string;
}

export interface PromptRunDynamicWorkflowMaterializationSummary {
  readonly trace: PromptRunDynamicWorkflowAssignedRunTrace;
}

export interface PromptRunDynamicWorkflowCompanionTurnContext {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
}

export interface PromptRunDynamicWorkflowCompanionTurnProfile<
  TExpectedOutput extends string = string,
  TDynamicAgent = unknown,
> {
  readonly runId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput?: TExpectedOutput;
  readonly dynamicAgent?: TDynamicAgent;
}

export interface PromptRunDynamicWorkflowCompanionTurnRun {
  readonly id: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly model?: string;
  readonly contextRefs: readonly PromptRunDynamicWorkflowContextRef[];
  readonly output?: {
    readonly data?: unknown;
  };
}

export interface PromptRunDynamicWorkflowCompanionTurnProjectionSnapshot<
  TExpectedOutput extends string = string,
  TDynamicAgent = unknown,
> {
  readonly companion: PromptRunDynamicWorkflowCompanionTurnProfile<TExpectedOutput, TDynamicAgent>;
  readonly context: readonly PromptRunDynamicWorkflowCompanionTurnContext[];
  readonly model?: string;
  readonly outputData: {
    readonly expectedOutput?: TExpectedOutput;
    readonly dynamicAgent?: TDynamicAgent;
  };
}
