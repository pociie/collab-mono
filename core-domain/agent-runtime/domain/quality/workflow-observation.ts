export type WorkflowObservation = {
  readonly runId: string;
  readonly declarationId: string;
  readonly capturedAt: Date;
  readonly confidence?: {
    readonly score: number;
    readonly threshold: number;
    readonly decision: string;
    readonly lowConfidenceAction?: string;
    readonly recovered?: boolean;
  };
  readonly consensus?: {
    readonly agreementScore: number;
    readonly quorumStatus: string;
    readonly dissentCount: number;
    readonly decision: string;
  };
  readonly context?: {
    readonly loadedContextCount: number;
    readonly handoffPackageCount: number;
    readonly missingHandoffPackageCount: number;
    readonly continuationStateLoadedCount: number;
    readonly handoffPackageCreatedCount: number;
    readonly staleContextRejectedCount: number;
    readonly reusedContextRefCount: number;
    readonly rejectedApproachAvoidedCount: number;
    readonly handoffRevisionCount: number;
    readonly evidenceGateMissingCount: number;
    readonly operatorInterventionCount: number;
    readonly handoffContextKinds: readonly string[];
    readonly overBudgetWarnings: number;
  };
  readonly policy?: {
    readonly runtimeHookBlocks: number;
    readonly runtimeHookWarnings: number;
    readonly approvalDecisionCount: number;
    readonly requiredApprovals: readonly string[];
    readonly blockedCapabilities: readonly string[];
    readonly unresolvedSkillRefs?: number;
    readonly riskyMcpApprovals?: number;
    readonly runtimeHookDispatches?: number;
    readonly runtimeHookDurationMs?: number;
    readonly routeKind?: string;
    readonly routeTopology?: string;
    readonly routeClassifier?: string;
    readonly selectedAgentCount?: number;
    readonly selectedAgentIds?: readonly string[];
    readonly routingPolicyAdjustmentCount?: number;
    readonly missingContextKindCount?: number;
  };
  readonly spans: {
    readonly agentTurns: number;
    readonly toolCalls: number;
    readonly failedToolCalls: number;
    readonly handoffs: number;
    readonly guardrailRejections: number;
    readonly totalTokens: number;
    readonly durationMs: number;
    readonly reasoningSteps: number;
  };
  readonly outcome: 'completed' | 'policy_exceeded' | 'approval_required' | 'error';
};
