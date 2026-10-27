export type RuntimeSessionState =
  | 'initializing'
  | 'active'
  | 'paused'
  | 'blocked'
  | 'completed'
  | 'superseded'
  | 'archived';

export type RuntimeCoordinatorMode =
  | 'local_owner'
  | 'coordination_and_integration'
  | 'coordination_only';

export type RuntimeAgentResponsibilityClass =
  | 'orchestrator'
  | 'integration_owner'
  | 'domain_lead'
  | 'builder'
  | 'validator'
  | 'specialist';

export type RuntimeAgentSourceLayer =
  | 'framework_default'
  | 'project_profile'
  | 'loop_local'
  | 'user_runtime_selection';

export type RuntimeAgentActivation = 'fixed' | 'conditional' | 'dynamic';

export type RuntimeAgentAuthorityMode =
  | 'advisory'
  | 'bounded_owner'
  | 'independent_validation'
  | 'coordination_only'
  | 'coordination_and_integration'
  | 'subtree_integration';

export type RuntimeCommitBoundary = 'none' | 'assignment' | 'subtree' | 'integration';

export type RuntimeAssignmentStatus =
  | 'queued'
  | 'running'
  | 'waiting_context'
  | 'waiting_approval'
  | 'paused'
  | 'blocked'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface RuntimeSessionCompositionSnapshot {
  readonly compositionId: string;
  readonly sessionId: string;
  readonly loopId: string;
  readonly frameworkCatalogRef: string;
  readonly projectAuthorityMapRef?: string;
  readonly mergeOrder: readonly string[];
  readonly coordinatorMode: RuntimeCoordinatorMode;
  readonly integrationOwnerBindingRef?: string;
  readonly profileRefs: readonly string[];
  readonly humanGates: readonly string[];
  readonly userRuntimeSelectionRef?: string;
  readonly narrowedFields: readonly string[];
  readonly sourceDigest?: string;
  readonly resolvedAt: string;
}

export interface RuntimeSessionAgentBindingSnapshot {
  readonly bindingId: string;
  readonly compositionId: string;
  readonly sessionId: string;
  readonly agentId: string;
  readonly responsibilityClass: RuntimeAgentResponsibilityClass;
  readonly sourceLayer: RuntimeAgentSourceLayer;
  readonly profileRef?: string;
  readonly activation: RuntimeAgentActivation;
  readonly authorityMode: RuntimeAgentAuthorityMode;
  readonly outcomeContract: string;
  readonly outputContract: string;
  readonly parentBindingId?: string;
  readonly validatorBindingId?: string;
  readonly decisionScopes: readonly string[];
  readonly nonAuthority: readonly string[];
  readonly delegationPolicy: readonly string[];
  readonly commitBoundary: RuntimeCommitBoundary;
  readonly escalationTriggers: readonly string[];
}

export interface RuntimeSessionAssignmentSnapshot {
  readonly assignmentId: string;
  readonly sessionId: string;
  readonly runId: string;
  readonly parentAssignmentId?: string;
  readonly bindingId: string;
  readonly workerRef: string;
  readonly agentId: string;
  readonly objective: string;
  readonly outputContract: string;
  readonly status: RuntimeAssignmentStatus;
  readonly readRefs: readonly string[];
  readonly writeScope: readonly string[];
  readonly resourceClaimRefs: readonly string[];
  readonly validationRefs: readonly string[];
  readonly stopConditions: readonly string[];
  readonly userRuntimeSelectionRef?: string;
  readonly narrowedFields: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RuntimeSessionOwnershipClaimSnapshot {
  readonly claimId: string;
  readonly sessionId: string;
  readonly assignmentId: string;
  readonly ownerAgentId: string;
  readonly scopeKind: 'file' | 'directory' | 'package' | 'service' | 'contract';
  readonly scopeRef: string;
  readonly mode: 'read' | 'write' | 'validate' | 'integrate';
  readonly state: 'active' | 'released' | 'transferred' | 'conflicted';
  readonly leaseExpiresAt?: string;
  readonly transferredFromClaimId?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RuntimeSessionDecisionSnapshot {
  readonly decisionId: string;
  readonly sessionId: string;
  readonly assignmentId?: string;
  readonly kind: string;
  readonly authority: 'agent' | 'validator' | 'orchestrator' | 'human';
  readonly outcome: 'accepted' | 'narrowed' | 'rejected' | 'deferred';
  readonly rationale: string;
  readonly evidenceRefs: readonly string[];
  readonly createdAt: string;
}

export interface RuntimeSessionEventSnapshot {
  readonly eventId: string;
  readonly sessionId: string;
  readonly sliceRef?: string;
  readonly runId?: string;
  readonly assignmentId?: string;
  readonly type: string;
  readonly status: string;
  readonly correlationId?: string;
  readonly causationId?: string;
  readonly payload?: Readonly<Record<string, unknown>>;
  readonly createdAt: string;
}

interface RuntimeCompatibilityBindingInput {
  readonly sessionId: string;
  readonly runId: string;
  readonly agentId: string;
  readonly objective: string;
  readonly createdAt: string;
  readonly parentRunId?: string;
  readonly provider?: string;
  readonly model?: string;
  readonly status?: RuntimeAssignmentStatus;
}

/**
 * Restrictive bridge for runtimes that predate explicit agent profiles.
 * It records the real execution topology without inferring write authority from
 * a label, provider, or model name. A project/loop composition may replace
 * these snapshots when it has an explicit authority map.
 */
export class RuntimeWorkSessionCompatibility {
  static composition(sessionId: string, resolvedAt: string): RuntimeSessionCompositionSnapshot {
    return {
      compositionId: this.compositionId(sessionId),
      sessionId,
      loopId: 'chat-runtime-compatibility',
      frameworkCatalogRef: 'framework:agent-catalog',
      mergeOrder: ['framework_default', 'project_profile', 'loop_local', 'user_runtime_selection'],
      coordinatorMode: 'coordination_only',
      profileRefs: [],
      humanGates: ['destructive_operation', 'public_contract_break', 'production_release'],
      narrowedFields: [],
      resolvedAt,
    };
  }

  static orchestratorBinding(input: RuntimeCompatibilityBindingInput): {
    binding: RuntimeSessionAgentBindingSnapshot;
    assignment: RuntimeSessionAssignmentSnapshot;
  } {
    return this.bindingAndAssignment({
      ...input,
      responsibilityClass: 'orchestrator',
      authorityMode: 'coordination_only',
      activation: 'fixed',
      outcomeContract:
        'Coordinate the run and integrate evidence without claiming implementation ownership.',
      outputContract: 'A traceable orchestration result and handoff.',
      nonAuthority: ['implementation_write', 'bounded_contract_approval', 'production_release'],
    });
  }

  static subAgentBinding(input: RuntimeCompatibilityBindingInput): {
    binding: RuntimeSessionAgentBindingSnapshot;
    assignment: RuntimeSessionAssignmentSnapshot;
  } {
    return this.bindingAndAssignment({
      ...input,
      responsibilityClass: 'specialist',
      authorityMode: 'advisory',
      activation: 'dynamic',
      outcomeContract: 'Produce bounded evidence or a proposed result for the parent assignment.',
      outputContract: 'A result that states scope, evidence, uncertainty, and validation status.',
      nonAuthority: [
        'unclaimed_write',
        'shared_contract_change',
        'subtree_completion_approval',
        'production_release',
      ],
    });
  }

  static compositionId(sessionId: string): string {
    return `composition:${sessionId}:runtime-compat-v1`;
  }

  static bindingId(runId: string): string {
    return `binding:${runId}`;
  }

  static assignmentId(runId: string): string {
    return `assignment:${runId}`;
  }

  private static bindingAndAssignment(
    input: RuntimeCompatibilityBindingInput & {
      responsibilityClass: RuntimeAgentResponsibilityClass;
      authorityMode: RuntimeAgentAuthorityMode;
      activation: RuntimeAgentActivation;
      outcomeContract: string;
      outputContract: string;
      nonAuthority: readonly string[];
    },
  ): {
    binding: RuntimeSessionAgentBindingSnapshot;
    assignment: RuntimeSessionAssignmentSnapshot;
  } {
    const bindingId = this.bindingId(input.runId);
    const runtimeSelection =
      input.provider || input.model ? `runtime-selection:${input.runId}` : undefined;
    return {
      binding: {
        bindingId,
        compositionId: this.compositionId(input.sessionId),
        sessionId: input.sessionId,
        agentId: input.agentId,
        responsibilityClass: input.responsibilityClass,
        sourceLayer: 'framework_default',
        activation: input.activation,
        authorityMode: input.authorityMode,
        outcomeContract: input.outcomeContract,
        outputContract: input.outputContract,
        parentBindingId: input.parentRunId ? this.bindingId(input.parentRunId) : undefined,
        decisionScopes: [],
        nonAuthority: [...input.nonAuthority],
        delegationPolicy: [],
        commitBoundary: 'none',
        escalationTriggers: [
          'scope_overlap',
          'authority_required',
          'validation_failure',
          'human_gate_required',
        ],
      },
      assignment: {
        assignmentId: this.assignmentId(input.runId),
        sessionId: input.sessionId,
        runId: input.runId,
        parentAssignmentId: input.parentRunId ? this.assignmentId(input.parentRunId) : undefined,
        bindingId,
        workerRef: input.runId,
        agentId: input.agentId,
        objective: input.objective,
        outputContract: input.outputContract,
        status: input.status ?? 'running',
        readRefs: [],
        writeScope: [],
        resourceClaimRefs: [],
        validationRefs: [],
        stopConditions: [
          'objective_satisfied',
          'authority_boundary_reached',
          'human_gate_required',
        ],
        userRuntimeSelectionRef: runtimeSelection,
        narrowedFields: runtimeSelection ? ['provider', 'model'] : [],
        createdAt: input.createdAt,
        updatedAt: input.createdAt,
      },
    };
  }
}
