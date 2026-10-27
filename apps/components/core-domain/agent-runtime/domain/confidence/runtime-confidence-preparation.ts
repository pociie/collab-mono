import type {
  ExecutionTaskClass,
} from './execution-confidence.js';
import {
  ExecutionTaskClassInference,
} from './execution-confidence.js';

export interface RuntimeConfidencePreparationAgentCandidate {
  readonly id: string;
  readonly scope?: readonly string[];
}

export interface RuntimeConfidencePreparationAgent {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly scope?: readonly string[];
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
}

export type RuntimeConfidencePreparationLowAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface RuntimeConfidencePreparationPolicySnapshot {
  readonly threshold?: number;
  readonly spawnBudgetHint?: number;
  readonly lowConfidenceAction?: RuntimeConfidencePreparationLowAction;
}

export interface RuntimeConfidencePreparationPolicyMaterial {
  readonly confidenceThreshold?: number;
  readonly spawnBudgetHint?: number;
  readonly lowConfidenceAction?: RuntimeConfidencePreparationLowAction;
}

export interface RuntimeConfidenceEvaluationTaskPolicyMaterial {
  readonly threshold?: number;
  readonly spawnBudgetHint?: number;
}

export interface RuntimeConfidencePreparationHandoff {
  readonly confidencePolicy?: RuntimeConfidencePreparationPolicySnapshot;
}

export interface RuntimeConfidencePreparationInput {
  readonly intent?:
    | 'workspace_edit'
    | 'status_query'
    | 'model_response'
    | 'context_request'
    | 'approval_flow'
    | 'agent_configuration'
    | 'workflow_management'
    | 'failure_recovery';
  readonly agentCandidates?: readonly RuntimeConfidencePreparationAgentCandidate[];
  readonly agent?: RuntimeConfidencePreparationAgent;
  readonly handoffFlow?: RuntimeConfidencePreparationHandoff;
  readonly contextRefs?: readonly unknown[];
  readonly outputContractRef?: string;
}

export interface RuntimeConfidenceAgentCandidate {
  readonly id: string;
  readonly role?: string;
  readonly scope?: readonly string[];
}

export interface RuntimeConfidencePrimaryAgentCandidate {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly scope?: readonly string[];
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
}

export interface RuntimeConfidenceVerificationSignals {
  readonly hasTests?: boolean;
  readonly hasDiff?: boolean;
  readonly hasOutputContract?: boolean;
  readonly hasReviewCriteria?: boolean;
}

export interface RuntimeConfidenceLoadedContextSource {
  count(): number;
}

export interface RuntimeConfidenceRuntimeManifestSnapshot {
  readonly provider?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly loadedContextCount?: number;
}

export interface RuntimeConfidenceRuntimeManifestInput {
  readonly provider?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly loadedContext?: RuntimeConfidenceLoadedContextSource | readonly unknown[];
}

export class RuntimeConfidenceRuntimeManifest {
  private constructor(private readonly value: RuntimeConfidenceRuntimeManifestSnapshot) {}

  static from(input: RuntimeConfidenceRuntimeManifestInput): RuntimeConfidenceRuntimeManifest {
    return new RuntimeConfidenceRuntimeManifest({
      provider: input.provider,
      model: input.model,
      workspacePath: input.workspacePath,
      loadedContextCount: loadedContextCount(input.loadedContext),
    });
  }

  snapshot(): RuntimeConfidenceRuntimeManifestSnapshot {
    return { ...this.value };
  }

  evaluationManifest(): RuntimeConfidenceRuntimeManifestSnapshot {
    return this.snapshot();
  }
}

export class RuntimeConfidencePreparationPolicy {
  private constructor(private readonly value: RuntimeConfidencePreparationPolicySnapshot) {}

  static from(input: RuntimeConfidencePreparationPolicySnapshot): RuntimeConfidencePreparationPolicy {
    return new RuntimeConfidencePreparationPolicy({ ...input });
  }

  static fromHandoff(
    handoff: RuntimeConfidencePreparationHandoff | undefined,
  ): RuntimeConfidencePreparationPolicy | undefined {
    return handoff?.confidencePolicy
      ? RuntimeConfidencePreparationPolicy.from(handoff.confidencePolicy)
      : undefined;
  }

  threshold(): number | undefined {
    return this.value.threshold;
  }

  spawnBudgetHint(): number | undefined {
    return this.value.spawnBudgetHint;
  }

  lowConfidenceAction(): RuntimeConfidencePreparationLowAction | undefined {
    return this.value.lowConfidenceAction;
  }

  snapshot(): RuntimeConfidencePreparationPolicySnapshot {
    return { ...this.value };
  }

  preparationPolicyMaterial(): RuntimeConfidencePreparationPolicyMaterial {
    return {
      confidenceThreshold: this.threshold(),
      spawnBudgetHint: this.spawnBudgetHint(),
      lowConfidenceAction: this.lowConfidenceAction(),
    };
  }

  evaluationTaskPolicyMaterial(): RuntimeConfidenceEvaluationTaskPolicyMaterial {
    return {
      threshold: this.threshold(),
      spawnBudgetHint: this.spawnBudgetHint(),
    };
  }
}

export class RuntimeConfidencePreparationRequest {
  private constructor(private readonly input: RuntimeConfidencePreparationInput) {}

  static from(input: RuntimeConfidencePreparationInput): RuntimeConfidencePreparationRequest {
    return new RuntimeConfidencePreparationRequest(clonePreparationInput(input));
  }

  agentCandidates(): readonly RuntimeConfidenceAgentCandidate[] | undefined {
    if (this.input.agentCandidates?.length) {
      return this.input.agentCandidates.map(agent => ({
        id: agent.id,
        role: agent.scope?.[0],
        scope: cloneOptionalStringArray(agent.scope),
      }));
    }
    return this.input.agent ? [{
      id: this.input.agent.id,
      role: this.input.agent.scope?.[0],
      scope: cloneOptionalStringArray(this.input.agent.scope),
    }] : undefined;
  }

  agentScope(): readonly string[] | undefined {
    return cloneOptionalStringArray(this.input.agent?.scope);
  }

  taskClass(): ExecutionTaskClass {
    if (this.input.outputContractRef === 'contract:markdown-document-draft') {
      return 'document_draft';
    }
    return ExecutionTaskClassInference.from({
      intent: this.input.intent,
      agentScope: this.agentScope(),
      contextRefs: this.input.contextRefs,
    }).taskClass();
  }

  confidencePolicy(): RuntimeConfidencePreparationPolicy | undefined {
    return RuntimeConfidencePreparationPolicy.fromHandoff(this.input.handoffFlow);
  }

  primaryAgentCandidate(): RuntimeConfidencePrimaryAgentCandidate | undefined {
    const agent = this.input.agent;
    if (!agent) return undefined;
    return {
      id: agent.id,
      name: agent.name,
      tier: agent.tier,
      scope: cloneOptionalStringArray(agent.scope),
      skills: cloneOptionalStringArray(agent.skills),
      mcps: cloneOptionalStringArray(agent.mcps),
      assistantHooks: cloneOptionalStringArray(agent.assistantHooks),
    };
  }

  verificationSignals(): RuntimeConfidenceVerificationSignals | undefined {
    if (this.input.outputContractRef === 'contract:markdown-document-draft') {
      return { hasOutputContract: true, hasReviewCriteria: true };
    }
    return this.input.intent === 'workspace_edit'
      ? { hasDiff: true, hasReviewCriteria: true }
      : undefined;
  }
}

function clonePreparationInput(
  input: RuntimeConfidencePreparationInput,
): RuntimeConfidencePreparationInput {
  return {
    intent: input.intent,
    agentCandidates: input.agentCandidates?.map(agent => ({
      id: agent.id,
      scope: cloneOptionalStringArray(agent.scope),
    })),
    contextRefs: input.contextRefs ? [...input.contextRefs] : undefined,
    outputContractRef: input.outputContractRef,
    agent: input.agent
      ? {
          id: input.agent.id,
          name: input.agent.name,
          tier: input.agent.tier,
          scope: cloneOptionalStringArray(input.agent.scope),
          skills: cloneOptionalStringArray(input.agent.skills),
          mcps: cloneOptionalStringArray(input.agent.mcps),
          assistantHooks: cloneOptionalStringArray(input.agent.assistantHooks),
        }
      : undefined,
    handoffFlow: input.handoffFlow
      ? {
          confidencePolicy: input.handoffFlow.confidencePolicy
            ? { ...input.handoffFlow.confidencePolicy }
            : undefined,
        }
      : undefined,
  };
}

function cloneOptionalStringArray(input: readonly string[] | undefined): readonly string[] | undefined {
  return input ? [...input] : undefined;
}

function loadedContextCount(
  input: RuntimeConfidenceRuntimeManifestInput['loadedContext'],
): number | undefined {
  if (!input) {
    return undefined;
  }

  if (isReadonlyArray(input)) {
    return input.length;
  }

  return input.count();
}

function isReadonlyArray(input: RuntimeConfidenceRuntimeManifestInput['loadedContext']): input is readonly unknown[] {
  return Array.isArray(input);
}
