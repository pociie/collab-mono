import type { WorkflowAIClient } from '../ports/outbound/workflow-ai-client.js';
import { WORKFLOW_PLAN_SCHEMA } from '../ports/outbound/workflow-ai-client-schema.js';
import type {
  AgentEntryItem,
  GenerateWorkflowPlanInput,
  GeneratedWorkflowPlanBody,
  GoalSummaryItem,
  WorkflowPlan,
} from '../../domain/workflow-declaration/index.js';
import {
  WorkflowPlanFallback,
  WorkflowPlanGenerationResult,
  WorkflowPlanGenerationRetrySchedule,
  WorkflowPlannerPrompt,
} from '../../domain/workflow-declaration/index.js';
import {
  TimerWorkflowPlanGenerationAttemptDelay,
  type WorkflowPlanGenerationAttemptDelay,
} from '../workflow-plan-generation-attempt-delay.js';
import {
  SystemRuntimeClock,
  type RuntimeClock,
} from '../runtime-clock.js';

export type {
  WorkflowPlanGenerationAttempt,
  WorkflowPlanGenerationAttemptDelay,
} from '../workflow-plan-generation-attempt-delay.js';

// ── Use-case error ────────────────────────────────────────────────────────────

export class WorkflowGenerationError extends Error {
  constructor(
    message: string,
    public readonly cause: unknown,
    public readonly attempts: number,
  ) {
    super(message);
    this.name = 'WorkflowGenerationError';
  }
}

// ── Options ───────────────────────────────────────────────────────────────────

export interface GenerateWorkflowPlanOptions {
  onAttempt?: (attempt: number, maxAttempts: number) => void;
}

export interface WorkflowPlanGenerationRequestMaterialAssembly {
  assemble(input: GenerateWorkflowPlanInput): WorkflowPlanGenerationRequestMaterial;
}

export class DefaultWorkflowPlanGenerationRequestMaterialAssembler
implements WorkflowPlanGenerationRequestMaterialAssembly {
  assemble(input: GenerateWorkflowPlanInput): WorkflowPlanGenerationRequestMaterial {
    return WorkflowPlanGenerationRequestMaterial.from(input);
  }
}

export interface WorkflowPlanGenerationRunnerDependencies {
  readonly requestMaterialAssembler?: WorkflowPlanGenerationRequestMaterialAssembly;
  readonly retrySchedule?: WorkflowPlanGenerationRetrySchedule;
  readonly attemptDelay?: WorkflowPlanGenerationAttemptDelay;
  readonly clock?: RuntimeClock;
}

// ── Use-case factory ──────────────────────────────────────────────────────────

export function createGenerateWorkflowPlanUseCase(
  aiClient: WorkflowAIClient,
  dependencies: WorkflowPlanGenerationRunnerDependencies = {},
) {
  const runner = new WorkflowPlanGenerationRunner(aiClient, dependencies);
  return {
    async execute(
      input: GenerateWorkflowPlanInput,
      options: GenerateWorkflowPlanOptions = {},
    ): Promise<WorkflowPlan> {
      return runner.generate(input, options);
    },
  };
}

export class WorkflowPlanGenerationRunner {
  private readonly requestMaterialAssembler: WorkflowPlanGenerationRequestMaterialAssembly;
  private readonly retrySchedule: WorkflowPlanGenerationRetrySchedule;
  private readonly attemptDelay: WorkflowPlanGenerationAttemptDelay;
  private readonly clock: RuntimeClock;

  constructor(
    private readonly aiClient: WorkflowAIClient,
    private readonly dependencies: WorkflowPlanGenerationRunnerDependencies = {},
  ) {
    this.requestMaterialAssembler =
      dependencies.requestMaterialAssembler ?? new DefaultWorkflowPlanGenerationRequestMaterialAssembler();
    this.retrySchedule =
      dependencies.retrySchedule ?? WorkflowPlanGenerationRetrySchedule.defaults();
    this.attemptDelay =
      dependencies.attemptDelay ?? new TimerWorkflowPlanGenerationAttemptDelay();
    this.clock =
      dependencies.clock ?? new SystemRuntimeClock();
  }

  async generate(
    input: GenerateWorkflowPlanInput,
    options: GenerateWorkflowPlanOptions,
  ): Promise<WorkflowPlan> {
    const generationMaterial = this.requestMaterialAssembler.assemble(input);
    let lastError: unknown;

    for (const attempt of this.retrySchedule.attempts()) {
      await this.attemptDelay.wait(attempt);

      options.onAttempt?.(attempt.number, this.retrySchedule.maxAttempts());

      try {
        const raw = await this.aiClient.generateStructured<GeneratedWorkflowPlanBody>(
          generationMaterial.structuredGenerationInput(),
        );
        return generationMaterial.workflowPlanFrom(raw, this.generatedAt());
      } catch (err) {
        lastError = err;
      }
    }

    throw new WorkflowGenerationError(
      `워크플로를 생성하지 못했습니다. AI가 ${this.retrySchedule.maxAttempts()}회 시도 후 응답하지 않았습니다.`,
      lastError,
      this.retrySchedule.maxAttempts(),
    );
  }

  private generatedAt(): string {
    return this.clock.now().toISOString();
  }
}

export class WorkflowPlanGenerationRequestMaterial {
  private constructor(private readonly input: GenerateWorkflowPlanInput) {}

  static from(input: GenerateWorkflowPlanInput): WorkflowPlanGenerationRequestMaterial {
    return new WorkflowPlanGenerationRequestMaterial(input);
  }

  structuredGenerationInput(): Parameters<WorkflowAIClient['generateStructured']>[0] {
    const { system, user } = WorkflowPlannerPrompt.from(this.input).snapshot();
    return {
      system,
      user,
      schema: WORKFLOW_PLAN_SCHEMA as Record<string, unknown>,
      model: this.input.model,
      provider: this.input.provider,
    };
  }

  workflowPlanFrom(plan: GeneratedWorkflowPlanBody, generatedAt: string): WorkflowPlan {
    return WorkflowPlanGenerationResult.from({
      missionId: this.input.missionId,
      generatedAt,
      source: 'llm',
      plan,
    }).snapshot();
  }
}

// ── Fallback plan — only called explicitly by the user, never auto-triggered ──

export function buildFallbackPlan(
  goals: readonly GoalSummaryItem[],
  entries: readonly AgentEntryItem[],
  missionId: string,
  generatedAt: string = new SystemRuntimeClock().now().toISOString(),
): WorkflowPlan {
  return WorkflowPlanFallback.from({
    missionId,
    generatedAt,
    goals,
    entries,
  }).snapshot();
}
