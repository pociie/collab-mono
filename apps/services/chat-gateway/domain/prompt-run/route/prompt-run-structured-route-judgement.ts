import type {
  AgentWorkflowActionAuthority,
  AgentWorkflowPrimaryIntent,
  AgentWorkflowTopology,
  LlmRouteJudgement,
} from '../snapshot/prompt-run-conversation-snapshots.js';

export const PROMPT_RUN_STRUCTURED_ROUTE_PRIMARY_INTENTS = [
  'answer',
  'explain',
  'plan',
  'review',
  'edit_workspace',
  'continue_task',
  'inspect_status',
  'request_context',
  'configure_agent',
  'manage_workflow',
  'approve_or_reject',
  'recover_failure',
] as const satisfies readonly AgentWorkflowPrimaryIntent[];

export const PROMPT_RUN_STRUCTURED_ROUTE_TOPOLOGIES = [
  'direct',
  'chain',
  'parallel',
  'orchestrator_worker',
  'evaluator_optimizer',
  'human_interrupt',
  'configuration_update',
] as const satisfies readonly AgentWorkflowTopology[];

export const PROMPT_RUN_STRUCTURED_ROUTE_AUTHORITIES = [
  'read_only',
  'plan_only',
  'write_after_approval',
  'write_granted',
  'configuration_after_approval',
] as const satisfies readonly AgentWorkflowActionAuthority[];

export const PROMPT_RUN_STRUCTURED_ROUTE_COMPLEXITIES = [
  'simple',
  'compound',
  'open_ended',
] as const;

export const PROMPT_RUN_STRUCTURED_ROUTE_RISKS = [
  'low',
  'medium',
  'high',
] as const;

export const PROMPT_RUN_STRUCTURED_ROUTE_MODEL_TIERS = [
  'small',
  'default',
  'strong',
] as const;

export class PromptRunStructuredRouteJudgement {
  private constructor(private readonly judgement: LlmRouteJudgement) {}

  static fromRaw(raw: unknown): PromptRunStructuredRouteJudgement {
    if (!raw || typeof raw !== 'object') {
      throw new Error('Structured router returned a non-object judgement.');
    }
    const value = raw as Record<string, unknown>;
    return new PromptRunStructuredRouteJudgement({
      primaryIntent: enumValue(
        value.primaryIntent,
        PROMPT_RUN_STRUCTURED_ROUTE_PRIMARY_INTENTS,
        'primaryIntent',
      ),
      workflowTopology: enumValue(
        value.workflowTopology,
        PROMPT_RUN_STRUCTURED_ROUTE_TOPOLOGIES,
        'workflowTopology',
      ),
      actionAuthority: enumValue(
        value.actionAuthority,
        PROMPT_RUN_STRUCTURED_ROUTE_AUTHORITIES,
        'actionAuthority',
      ),
      complexity: enumValue(
        value.complexity,
        PROMPT_RUN_STRUCTURED_ROUTE_COMPLEXITIES,
        'complexity',
      ),
      risk: enumValue(
        value.risk,
        PROMPT_RUN_STRUCTURED_ROUTE_RISKS,
        'risk',
      ),
      needsHumanDecision: Boolean(value.needsHumanDecision),
      needsMoreContext: Boolean(value.needsMoreContext),
      selectedAgentIds: stringArray(value.selectedAgentIds),
      requiredCapabilities: stringArray(value.requiredCapabilities),
      requiredContextKinds: stringArray(value.requiredContextKinds),
      recommendedModelTier: enumValue(
        value.recommendedModelTier,
        PROMPT_RUN_STRUCTURED_ROUTE_MODEL_TIERS,
        'recommendedModelTier',
      ),
      confidence: clampConfidence(value.confidence),
      reasoning: typeof value.reasoning === 'string'
        ? value.reasoning.slice(0, 1_000)
        : 'Structured router did not provide reasoning.',
    });
  }

  snapshot(): LlmRouteJudgement {
    return this.judgement;
  }
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value === 'string' && allowed.includes(value as T)) return value as T;
  throw new Error(`Structured router returned invalid ${field}.`);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function clampConfidence(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, value));
}
